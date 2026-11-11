import {
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  Output,
  ViewChild,
  signal
} from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './header.html',
  styleUrl: './header.scss'
})

export class Header {
  @Input() menuOpen = false;
  @Input() sidebarCollapsed = false;
  @Output() menuToggle = new EventEmitter<void>();

  @ViewChild('profileContainer')
  profileContainer?: ElementRef<HTMLElement>;

  readonly profileOpen = signal(false);
  readonly query = signal('');

  toggleProfile(): void {
    this.profileOpen.update(value => !value);
  }

  closeProfile(): void {
    this.profileOpen.set(false);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.profileOpen()) return;

    const target = event.target;

    if (
      target instanceof Node &&
      !this.profileContainer?.nativeElement.contains(target)
    ) {
      this.closeProfile();
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeProfile();
  }
}
