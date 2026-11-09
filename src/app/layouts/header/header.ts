import { Component, EventEmitter, Input, Output, signal } from '@angular/core';

@Component({
  selector: 'app-header',
  imports: [],
  templateUrl: './header.html',
  styleUrl: './header.scss',
})
export class Header {
   @Input() menuOpen = false;
    @Output() menuToggle = new EventEmitter<void>();
    @Input() sidebarCollapsed = false;
    readonly profileOpen = signal(false); readonly query = signal('');
    toggleProfile() { this.profileOpen.update(v => !v) }
}
