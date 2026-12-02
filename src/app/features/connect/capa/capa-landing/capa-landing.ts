import { Component, signal } from '@angular/core';
import { TabsModule } from 'primeng/tabs';
import { CapaDashboard } from "../capa-dashboard/capa-dashboard";
import { CapaTracker } from "../capa-tracker/capa-tracker";

@Component({
  selector: 'app-capa-landing',
  standalone: true,
  imports: [TabsModule, CapaDashboard, CapaTracker],
  templateUrl: './capa-landing.html',
  styleUrl: './capa-landing.scss',
})
export class CapaLanding {

  readonly activeTab = signal('0');

  // Handle tab selection
  onTabChange(value: string | number | undefined): void {
    if (value === undefined) return;

    this.activeTab.set(String(value));
  }
}
