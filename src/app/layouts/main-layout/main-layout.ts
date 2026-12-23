import { Component, HostListener, computed, signal } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { Sidebar } from '../sidebar/sidebar';
import { Header } from '../header/header';
import { Footer } from '../footer/footer';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [RouterLink, RouterOutlet, Sidebar, Header, Footer],
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.scss'
})

export class MainLayout {
  // -------------------- SIDEBAR STATE --------------------
  readonly sidebarOpen = signal(false);
  readonly sidebarCollapsed = signal(false);

  // -------------------- ROUTE CONFIGURATION --------------------
  readonly logoRoute = computed(() => '/app/connect/home');

  // -------------------- SIDEBAR NAVIGATION --------------------
  toggleSidebar(): void {
    if (window.innerWidth >= 1024) {
      this.sidebarCollapsed.update(value => !value);
    } else {
      this.sidebarOpen.update(value => !value);
    }
  }

  closeSidebar(): void {
    this.sidebarOpen.set(false);
  }

  // -------------------- KEYBOARD EVENTS --------------------
  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeSidebar();
  }

  // -------------------- WINDOW EVENTS --------------------
  @HostListener('window:resize')
  onResize(): void {
    if (window.innerWidth >= 1024) {
      this.closeSidebar();
    }
  }
}
