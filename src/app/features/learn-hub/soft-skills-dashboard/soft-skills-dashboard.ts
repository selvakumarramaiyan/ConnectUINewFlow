
import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  DestroyRef,
  OnInit,
  ViewChild,
  computed,
  inject,
  signal
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { ProgressBarModule } from 'primeng/progressbar';
import { SelectModule } from 'primeng/select';
import { TagModule } from 'primeng/tag';
import { MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import {
  EMPTY,
  Subject,
  catchError,
  finalize,
  switchMap
} from 'rxjs';

import { environment } from '../../../../environments/environment';
import { UserRole } from '../../../core/enums/user-role.enum';
import { SessionStateService } from '../../../core/services/session-state.service';
import { SoftSkillsService } from '../../../core/services/soft-skills.service';
import {
  GlobalTable,
  DropdownResolver,
  GridActionEvent
} from '../../../shared/components/global-table/global-table';

export interface SoftSkillsDashboardVideo {
  vId: number;
  videoTitle: string;
  orderId: number;
  isCompleted: boolean;
  completedOn: string | null;
  [key: string]: unknown;
}

export interface SoftSkillsDashboardResponse {
  requiredVideos: number;
  completedVideos: number;
  pendingVideos: number;
  completionPercentage: number;
  certificatesEarned: number;
  certificateEligible: boolean;
  employeeName: string;
  completionDate: string | null;
}

export interface UserLookupDto {
  userId: number;
  fullName: string;
}

export interface UserDropdownResponseDto {
  user_ID: number;
  username: string | null;
  first_Name: string | null;
  last_Name: string | null;
  fullName: string;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T | null;
}

const LMS_ROLES: readonly UserRole[] = [
  UserRole.SuperAdmin,
  UserRole.Auditor,
  UserRole.User,
  UserRole.Client,
  UserRole.TeamLead,
  UserRole.Manager,
  UserRole.LMSAdmin,
  UserRole.Bot,
  UserRole.PracticeLead
];

@Component({
  selector: 'app-soft-skills-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    SelectModule,
    ButtonModule,
    ProgressBarModule,
    TagModule,
    ToastModule,
    DialogModule,
    GlobalTable
  ],
  providers: [MessageService],
  templateUrl: './soft-skills-dashboard.html',
  // Dashboard-only styling; no external SCSS file and no GlobalTable changes.
  styles: [`
    :host { display: block; width: 100%; min-width: 0; }

    /* Only the Soft Skills grid toolbar: label and select on one line. */
    :host ::ng-deep .soft-skills-video-grid app-global-table > div > div:first-child > div:nth-child(2) > div {
      display: flex;
      flex-direction: row;
      align-items: center;
      gap: 8px;
    }
    :host ::ng-deep .soft-skills-video-grid app-global-table > div > div:first-child > div:nth-child(2) > div > label {
      margin: 0;
      white-space: nowrap;
    }

    /* Reuse GlobalTable while adjusting its cell density only on this page. */
    :host ::ng-deep .soft-skills-video-grid .p-datatable-table th {
      padding: 10px 12px !important;
      white-space: nowrap;
    }
    :host ::ng-deep .soft-skills-video-grid .p-datatable-table td {
      padding: 4px 10px !important;
      white-space: nowrap;
    }
    :host ::ng-deep .soft-skills-video-grid .p-datatable .p-tag {
      font-weight: 400 !important;
    }
  `]
})
export class SoftSkillsDashboard implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly service = inject(SoftSkillsService);
  private readonly session = inject(SessionStateService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly messageService = inject(MessageService);

  private readonly dashboardRequests = new Subject<number | null>();
  private readonly usersUrl = `${environment.apiBaseUrl}/api/users`;

  @ViewChild(GlobalTable) grid?: GlobalTable<SoftSkillsDashboardVideo>;

  // The SP returns DropdownFunction="getVideoCompletionStatus".
  // The existing GlobalTable resolves it using this input (no shared edits).
  readonly dropdownResolvers: Record<string, DropdownResolver> = {
    getVideoCompletionStatus: () => [
      { label: 'All', value: null },
      { label: 'Completed', value: true },
      { label: 'Incompleted', value: false }
    ]
  };

  readonly isSuperAdmin = computed(
    () => this.session.userRole() === UserRole.SuperAdmin
  );

  readonly isLMSAdmin = computed(
    () => this.session.userRole() === UserRole.LMSAdmin
  );

  readonly canSelectEmployee = computed(
    () => this.isSuperAdmin() || this.isLMSAdmin()
  );

  readonly canViewDashboard = computed(() => {
    const role = this.session.userRole();
    return role != null && LMS_ROLES.includes(role);
  });

  readonly canViewOwnDashboard = computed(
    () => this.canViewDashboard() && !this.canSelectEmployee()
  );

  readonly users = signal<UserLookupDto[]>([]);
  readonly selectedUserId = signal<number | null>(null);
  readonly usersLoading = signal(false);
  readonly userErrorMessage = signal('');

  readonly dashboard = signal<SoftSkillsDashboardResponse | null>(null);
  readonly loading = signal(false);
  readonly errorMessage = signal('');

  readonly selectedVideo = signal<SoftSkillsDashboardVideo | null>(null);
  readonly showVideoDialog = signal(false);

  readonly pageSize = 50;
  readonly pageSizeOptions = [50, 100, 150, 200];

  readonly gridEndpoint = computed(() => {
    const userId = this.canSelectEmployee()
      ? this.selectedUserId() ?? undefined
      : undefined;

    return this.service.getDashboardGridEndpoint(userId);
  });

  readonly completionPercentage = computed(() => {
    const value = this.dashboard()?.completionPercentage ?? 0;
    return Math.max(0, Math.min(100, value));
  });

  readonly requiredVideos = computed(
    () => this.dashboard()?.requiredVideos ?? 0
  );

  readonly completedVideos = computed(
    () => this.dashboard()?.completedVideos ?? 0
  );

  readonly pendingVideos = computed(
    () => this.dashboard()?.pendingVideos ?? 0
  );

  readonly certificatesEarned = computed(
    () => this.dashboard()?.certificatesEarned ?? 0
  );

  readonly certificateEligible = computed(
    () => this.dashboard()?.certificateEligible ?? false
  );

  readonly canRefresh = computed(
    () =>
      !this.loading() &&
      this.canViewDashboard() &&
      (
        this.canViewOwnDashboard() ||
        (this.canSelectEmployee() && this.selectedUserId() !== null)
      )
  );

  ngOnInit(): void {
    this.initializeDashboardRequests();

    if (!this.canViewDashboard()) return;

    if (this.canSelectEmployee()) {
      this.loadUsers();
    } else {
      this.dashboardRequests.next(null);
    }
  }

  private initializeDashboardRequests(): void {
    this.dashboardRequests
      .pipe(
        switchMap(userId => {
          this.dashboard.set(null);
          this.errorMessage.set('');
          this.selectedVideo.set(null);
          this.showVideoDialog.set(false);

          if (
            !this.canViewDashboard() ||
            (this.canSelectEmployee() && userId === null)
          ) {
            this.loading.set(false);
            return EMPTY;
          }

          this.loading.set(true);

          return this.service.getDashboard(
            this.canSelectEmployee()
              ? userId ?? undefined
              : undefined
          ).pipe(
            catchError((error: HttpErrorResponse) => {
              this.setDashboardError(error);
              return EMPTY;
            }),
            finalize(() => this.loading.set(false))
          );
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(response => {
        if (!response.success) {
          this.dashboard.set(null);
          this.errorMessage.set(
            response.message || 'Unable to load the dashboard.'
          );
          return;
        }

        if (!response.data) {
          this.dashboard.set(null);
          this.errorMessage.set(
            'Dashboard data is not available.'
          );
          return;
        }

        this.dashboard.set(response.data);
      });
  }

  loadUsers(): void {
    if (!this.canSelectEmployee() || this.usersLoading()) return;

    this.usersLoading.set(true);
    this.userErrorMessage.set('');

    this.http.get<ApiResponse<UserDropdownResponseDto[]>>(this.usersUrl)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.usersLoading.set(false))
      )
      .subscribe({
        next: response => {
          if (!response.success) {
            this.users.set([]);
            this.userErrorMessage.set(
              response.message || 'Unable to load employees.'
            );
            return;
          }

          const users = (response.data ?? [])
            .filter(
              user => Number.isSafeInteger(user.user_ID) && user.user_ID > 0
            )
            .map(user => ({
              userId: user.user_ID,
              fullName:
                user.fullName?.trim() ||
                [user.first_Name, user.last_Name]
                  .filter(Boolean)
                  .join(' ')
                  .trim() ||
                user.username?.trim() ||
                `User ${user.user_ID}`
            }))
            .sort((a, b) => a.fullName.localeCompare(b.fullName));

          this.users.set(users);
        },
        error: (error: HttpErrorResponse) => {
          this.users.set([]);
          this.userErrorMessage.set(
            this.getErrorMessage(
              error,
              'Unable to retrieve the employee list.'
            )
          );
        }
      });
  }

  onUserChange(userId: number | null): void {
    if (!this.canSelectEmployee()) return;

    const selectedId =
      userId !== null &&
        Number.isSafeInteger(userId) &&
        userId > 0
        ? userId
        : null;

    this.selectedUserId.set(selectedId);
    this.dashboardRequests.next(selectedId);
  }

  refresh(): void {
    if (
      !this.canViewDashboard() ||
      (this.canSelectEmployee() && this.selectedUserId() === null) ||
      this.loading()
    ) {
      return;
    }

    this.dashboardRequests.next(
      this.canSelectEmployee() ? this.selectedUserId() : null
    );
  }

  onAction(event: GridActionEvent<Record<string, any>>): void {
    const video = event.row as SoftSkillsDashboardVideo;

    switch (event.method) {
      case 'viewTrainingVideo':
        this.viewTrainingVideo(video);
        break;

      default:
        this.messageService.add({
          severity: 'warn',
          summary: 'Action Not Configured',
          detail: `No handler is configured for ${event.method}.`,
          life: 3000
        });
    }
  }

  viewTrainingVideo(video: SoftSkillsDashboardVideo): void {
    this.selectedVideo.set(video);
    this.showVideoDialog.set(true);
  }

  closeVideoDialog(): void {
    this.showVideoDialog.set(false);
    this.selectedVideo.set(null);
  }

  async exportExcel(): Promise<void> {
    if (!this.grid || this.loading()) return;

    try {
      await this.grid.exportExcel();
    } catch (error) {
      console.error('Dashboard Excel export failed:', error);

      this.messageService.add({
        severity: 'error',
        summary: 'Export Failed',
        detail: 'Unable to export training videos to Excel.',
        life: 3000
      });
    }
  }

  private setDashboardError(error: HttpErrorResponse): void {
    this.dashboard.set(null);
    this.errorMessage.set(
      this.getErrorMessage(
        error,
        'Unable to communicate with the API. Please try again.'
      )
    );
  }

  private getErrorMessage(
    error: HttpErrorResponse,
    fallback: string
  ): string {
    const message: unknown = error.error?.message;

    return typeof message === 'string' && message.trim()
      ? message
      : fallback;
  }
}
