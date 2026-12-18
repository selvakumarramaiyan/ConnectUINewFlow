import { Component , input} from '@angular/core';

@Component({
  selector: 'app-my-dashboard',
  imports: [],
  templateUrl: './my-dashboard.html',
  styleUrl: './my-dashboard.scss',
})
export class MyDashboard {
  readonly ClientName = input<string>('');
  
  // Dashboard Summary
  readonly dashboardCards = [
    {
      label: 'Total Production',
      value: '—',
      icon: 'pi pi-chart-bar',
      color: 'text-purple-600',
      background: 'bg-purple-50',
    },
    {
      label: 'Active Work Force',
      value: '—',
      icon: 'pi pi-users',
      color: 'text-blue-600',
      background: 'bg-blue-50',
    },
    {
      label: 'Open Issues',
      value: '—',
      icon: 'pi pi-flag',
      color: 'text-orange-600',
      background: 'bg-orange-50',
    },
    {
      label: 'Total Documents',
      value: '—',
      icon: 'pi pi-file',
      color: 'text-green-600',
      background: 'bg-green-50',
    },
  ];
}
