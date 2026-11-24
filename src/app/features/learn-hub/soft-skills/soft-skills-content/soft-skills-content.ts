
import {
  Component,
  DestroyRef,
  HostListener,
  computed,
  inject,
  signal
} from '@angular/core';

import { ActivatedRoute } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import {
  DomSanitizer,
  SafeResourceUrl
} from '@angular/platform-browser';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { SoftSkillsService } from '../../../../core/services/soft-skills';
import { SoftSkillsSlide } from '../models/soft-skills.model';
import { SoftSkillsSidebarRecord } from '../../../../layouts/data/soft-skills-sidebar.mapper';
import { environment } from '../../../../../environments/environment';

@Component({
  selector: 'app-soft-skills-content',
  standalone: true,
  imports: [],
  templateUrl: './soft-skills-content.html'
})
export class SoftSkillsContent {

  private readonly route = inject(ActivatedRoute);
  private readonly service = inject(SoftSkillsService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly sanitizer = inject(DomSanitizer);

  // Existing database IDs for slide-based content.
  // Future improvement: use a backend ContentType.
  private readonly emailEtiquetteId = 8;
  private readonly usaIntroductionId = 16;

  private requestVersion = 0;

  // ==========================================
  // COMMON STATE
  // ==========================================

  readonly vId = signal(0);
  readonly contentTitle = signal('Soft Skills Content');

  readonly loading = signal(false);
  readonly errorMessage = signal('');

  // ==========================================
  // CONTENT TYPE
  // ==========================================

  readonly isEmailEtiquette = computed(
    () => this.vId() === this.emailEtiquetteId
  );

  readonly isUsaIntroduction = computed(
    () => this.vId() === this.usaIntroductionId
  );

  readonly isSlideContent = computed(
    () => this.isEmailEtiquette() || this.isUsaIntroduction()
  );

  readonly isVideo = signal(false);

  // ==========================================
  // SLIDE VIEWER STATE
  // ==========================================

  readonly slides = signal<SoftSkillsSlide[]>([]);
  readonly currentIndex = signal(0);
  readonly imageFailed = signal(false);

  readonly currentSlide = computed(
    () => this.slides()[this.currentIndex()] ?? null
  );

  readonly totalSlides = computed(
    () => this.slides().length
  );

  readonly displaySlideNumber = computed(
    () => this.totalSlides() > 0
      ? this.currentIndex() + 1
      : 0
  );

  readonly canGoPrevious = computed(
    () => this.currentIndex() > 0
  );

  readonly canGoNext = computed(
    () =>
      this.totalSlides() > 0 &&
      this.currentIndex() < this.totalSlides() - 1
  );

  readonly slideProgress = computed(
    () => this.totalSlides() > 0
      ? Math.round(
          (this.displaySlideNumber() / this.totalSlides()) * 100
        )
      : 0
  );

  // ==========================================
  // VIMEO VIDEO STATE
  // ==========================================

  readonly videoId = signal<string | null>(null);
  readonly videoUrl = signal<SafeResourceUrl | null>(null);

  // ==========================================
  // INITIALIZATION
  // ==========================================

  constructor() {

    this.route.paramMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(params => {

        const rawId = params.get('vId');
        const id = rawId === null ? 0 : Number(rawId);

        // Invalidate responses from previous routes.
        this.requestVersion++;

        this.resetContent();

        if (!Number.isSafeInteger(id) || id <= 0) {
          this.vId.set(0);
          this.errorMessage.set('Invalid training ID.');
          return;
        }

        this.vId.set(id);

        if (this.isSlideContent()) {
          this.loadSlides();
        } else {
          this.loadContent();
        }
      });
  }

  // ==========================================
  // RESET COMPONENT STATE
  // ==========================================

  private resetContent(): void {

    this.loading.set(false);
    this.errorMessage.set('');
    this.contentTitle.set('Soft Skills Content');

    this.slides.set([]);
    this.currentIndex.set(0);
    this.imageFailed.set(false);

    this.isVideo.set(false);
    this.videoId.set(null);
    this.videoUrl.set(null);
  }

  // ==========================================
  // LOAD SLIDES
  // ==========================================

  loadSlides(): void {

    if (!this.isSlideContent()) {
      return;
    }

    const version = ++this.requestVersion;

    this.loading.set(true);
    this.errorMessage.set('');

    this.slides.set([]);
    this.currentIndex.set(0);
    this.imageFailed.set(false);

    const isEmail = this.isEmailEtiquette();

    this.contentTitle.set(
      isEmail ? 'Email Etiquette' : 'USA Introduction'
    );

    const request$ = isEmail
      ? this.service.getEmailEtiquetteSlides()
      : this.service.getUsaIntroductionSlides();

    request$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({

        next: response => {

          if (version !== this.requestVersion) {
            return;
          }

          this.loading.set(false);

          if (!response.success) {
            this.errorMessage.set(
              response.message || 'Unable to load training slides.'
            );
            return;
          }

          const slideData = (response.data ?? [])
            .filter(
              slide =>
                Number.isFinite(slide.slideNumber) &&
                slide.slideNumber > 0 &&
                !!slide.imageUrl?.trim()
            )
            .sort((a, b) => a.slideNumber - b.slideNumber)
            .map(slide => ({
              ...slide,
              imageUrl: this.resolveImageUrl(slide.imageUrl)
            }));

          this.slides.set(slideData);
          this.currentIndex.set(0);
          this.imageFailed.set(false);
        },

        error: (error: HttpErrorResponse) => {

          if (version !== this.requestVersion) {
            return;
          }

          this.loading.set(false);
          this.showError(error);
        }
      });
  }

  // ==========================================
  // LOAD DYNAMIC CONTENT / VIDEO
  // ==========================================

  loadContent(): void {

    const currentId = this.vId();
    const version = ++this.requestVersion;

    this.loading.set(true);
    this.errorMessage.set('');

    this.isVideo.set(false);
    this.videoId.set(null);
    this.videoUrl.set(null);

    this.service.getSidebar()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({

        next: response => {

          if (version !== this.requestVersion) {
            return;
          }

          this.loading.set(false);

          if (!response.success) {
            this.errorMessage.set(
              response.message || 'Unable to load training content.'
            );
            return;
          }

          const record = this.findContent(
            response.data ?? [],
            currentId
          );

          if (!record || record.active !== 1) {
            this.errorMessage.set('Training content not found.');
            return;
          }

          this.contentTitle.set(
            record.training?.trim() || 'Soft Skills Content'
          );

          if (record.vFlag === 1) {
            this.configureVideo(record);
          }
        },

        error: (error: HttpErrorResponse) => {

          if (version !== this.requestVersion) {
            return;
          }

          this.loading.set(false);
          this.showError(error);
        }
      });
  }

  // ==========================================
  // FIND CONTENT RECURSIVELY
  // ==========================================

  private findContent(
    records: SoftSkillsSidebarRecord[],
    id: number
  ): SoftSkillsSidebarRecord | null {

    for (const record of records) {

      if (record.vId === id) {
        return record;
      }

      if (record.children?.length) {

        const found = this.findContent(
          record.children,
          id
        );

        if (found) {
          return found;
        }
      }
    }

    return null;
  }

  // ==========================================
  // VIMEO VIDEO CONFIGURATION
  // ==========================================

  private configureVideo(
    record: SoftSkillsSidebarRecord
  ): void {

    const id = record.videoId?.trim();

    if (!id || !/^\d+$/.test(id)) {
      this.errorMessage.set(
        'A valid Vimeo Video ID is not configured.'
      );
      return;
    }

    const url = `https://player.vimeo.com/video/${id}`;

    this.videoId.set(id);

    // Only a validated numeric Vimeo ID is allowed.
    this.videoUrl.set(
      this.sanitizer.bypassSecurityTrustResourceUrl(url)
    );

    this.isVideo.set(true);
  }

  // ==========================================
  // IMAGE URL RESOLUTION
  // ==========================================

  private resolveImageUrl(imageUrl: string): string {

    const apiBaseUrl =
      environment.apiBaseUrl.replace(/\/+$/, '');

    const apiOrigin = new URL(apiBaseUrl).origin;
    const imagePath = imageUrl.trim();

    // Restrict slide images to local API static-file paths.
    if (
      !imagePath.startsWith('/learn-hub/soft-skills/') ||
      imagePath.startsWith('//')
    ) {
      return '';
    }

    return new URL(imagePath, apiOrigin).href;
  }

  // ==========================================
  // REFRESH
  // ==========================================

  refresh(): void {

    if (this.loading() || this.vId() <= 0) {
      return;
    }

    if (this.isSlideContent()) {
      this.loadSlides();
    } else {
      this.loadContent();
    }
  }

  // ==========================================
  // SLIDE NAVIGATION
  // ==========================================

  selectSlide(index: number): void {

    if (
      !Number.isInteger(index) ||
      index < 0 ||
      index >= this.totalSlides()
    ) {
      return;
    }

    this.currentIndex.set(index);
    this.imageFailed.set(false);
  }

  previousSlide(): void {

    if (this.canGoPrevious()) {
      this.selectSlide(this.currentIndex() - 1);
    }
  }

  nextSlide(): void {

    if (this.canGoNext()) {
      this.selectSlide(this.currentIndex() + 1);
    }
  }

  firstSlide(): void {

    if (this.totalSlides() > 0) {
      this.selectSlide(0);
    }
  }

  lastSlide(): void {

    if (this.totalSlides() > 0) {
      this.selectSlide(this.totalSlides() - 1);
    }
  }

  // ==========================================
  // KEYBOARD NAVIGATION
  // ==========================================

  @HostListener('document:keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {

    if (
      !this.isSlideContent() ||
      this.loading() ||
      this.totalSlides() === 0 ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    ) {
      return;
    }

    const target = event.target as HTMLElement | null;

    // Don't intercept typing or native focused controls.
    if (
      target?.closest(
        'input, textarea, select, button, a, [contenteditable="true"]'
      )
    ) {
      return;
    }

    switch (event.key) {

      case 'ArrowLeft':
        if (this.canGoPrevious()) {
          event.preventDefault();
          this.previousSlide();
        }
        break;

      case 'ArrowRight':
        if (this.canGoNext()) {
          event.preventDefault();
          this.nextSlide();
        }
        break;

      case 'Home':
        event.preventDefault();
        this.firstSlide();
        break;

      case 'End':
        event.preventDefault();
        this.lastSlide();
        break;
    }
  }

  // ==========================================
  // IMAGE EVENTS
  // ==========================================

  onImageError(): void {
    this.imageFailed.set(true);
  }

  onImageLoad(): void {
    this.imageFailed.set(false);
  }

  // ==========================================
  // API ERROR HANDLING
  // ==========================================

  private showError(error: HttpErrorResponse): void {

    const message = error.error?.message;

    this.errorMessage.set(
      typeof message === 'string' && message.trim()
        ? message
        : 'Unable to communicate with the API. Please try again.'
    );
  }
}
