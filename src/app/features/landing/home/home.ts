import { Component, computed, signal } from '@angular/core';
import { DatePipe } from '@angular/common';

interface HomeAnnouncement {
  title: string;
  description: string;
  icon: string;
  category: string;
  color: string;
  background: string;
  date: string;
}

interface HomeEvent {
  title: string;
  description: string;
  icon: string;
  date: string;
  eventDate: string | null;
  background: string;
  iconColor: string;
}

interface UpcomingFeature {
  title: string;
  description: string;
  icon: string;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})

export class Home {
  readonly today = new Date();

  readonly greeting = computed(() => {
    const hour = this.today.getHours();

    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  });

  // Celebrations and upcoming events
  readonly events = signal<HomeEvent[]>([
    {
      title: 'Merry Christmas',
      description: 'May this festive season bring happiness, peace and wonderful moments to you and your family.',
      icon: '🎄',
      date: '25 December 2026',
      eventDate: '2026-12-25',
      background: 'bg-gradient-to-br from-green-50 to-emerald-100',
      iconColor: 'text-green-700'
    },
    {
      title: 'Happy New Year 2027',
      description: 'Welcome a new year filled with exciting opportunities, fresh goals and shared achievements.',
      icon: '🎆',
      date: '01 January 2027',
      eventDate: '2027-01-01',
      background: 'bg-gradient-to-br from-violet-50 to-purple-100',
      iconColor: 'text-purple-700'
    },
    {
      title: 'Cognet – 19th Anniversary',
      description: 'Celebrating 19 years of commitment, teamwork, innovation and excellence. Thank you for being part of our journey.',
      icon: '🏆',
      date: '19 Years of Excellence',
      eventDate: null,
      background: 'bg-gradient-to-br from-amber-50 to-orange-100',
      iconColor: 'text-amber-700'
    }
  ]);

  // Latest company and application announcements
  readonly announcements = signal<HomeAnnouncement[]>([
    {
      title: 'Welcome to the new CONNECT',
      description: 'Explore a modern digital workplace designed to simplify daily operations and improve the employee experience.',
      icon: 'pi pi-megaphone',
      category: 'Application',
      color: 'text-purple-700',
      background: 'bg-purple-50',
      date: 'Application Update'
    },
    {
      title: 'Christmas & New Year Celebrations',
      description: 'Get ready to celebrate the festive season with happiness, positivity and new opportunities.',
      icon: 'pi pi-gift',
      category: 'Celebration',
      color: 'text-green-700',
      background: 'bg-green-50',
      date: 'December 2026'
    },
    {
      title: 'Cognet – Celebrating 19 Years',
      description: 'A proud milestone celebrating our people, valued partnerships and continuous journey towards excellence.',
      icon: 'pi pi-trophy',
      category: 'Company',
      color: 'text-amber-700',
      background: 'bg-amber-50',
      date: 'Anniversary Special'
    },
    {
      title: 'CONNECT Application Enhancements',
      description: 'Look forward to improved navigation, streamlined workflows and an enhanced application experience.',
      icon: 'pi pi-desktop',
      category: 'Technology',
      color: 'text-blue-700',
      background: 'bg-blue-50',
      date: 'Upcoming Updates'
    }
  ]);

  // Upcoming application features
  readonly upcomingFeatures = signal<UpcomingFeature[]>([
    {
      title: 'Enhanced Production Workspace',
      description: 'A streamlined workspace for production activities, task management and daily operations.',
      icon: 'pi pi-th-large'
    },
    {
      title: 'Improved Analytics & Reporting',
      description: 'Enhanced dashboards and reports to provide meaningful operational insights.',
      icon: 'pi pi-chart-bar'
    },
    {
      title: 'Learn Hub Enhancements',
      description: 'An improved learning experience with better navigation and training management.',
      icon: 'pi pi-book'
    }
  ]);

  // Dashboard summary
  readonly summaryCards = computed(() => [
    {
      label: 'Latest Announcements',
      value: this.announcements().length.toString().padStart(2, '0'),
      icon: 'pi pi-megaphone',
      color: 'text-purple-700',
      background: 'bg-purple-50'
    },
    {
      label: 'Celebrations & Events',
      value: this.events().length.toString().padStart(2, '0'),
      icon: 'pi pi-calendar',
      color: 'text-green-700',
      background: 'bg-green-50'
    },
    {
      label: 'Upcoming Features',
      value: this.upcomingFeatures().length.toString().padStart(2, '0'),
      icon: 'pi pi-sparkles',
      color: 'text-blue-700',
      background: 'bg-blue-50'
    },
    {
      label: 'Years of Excellence',
      value: '19',
      icon: 'pi pi-trophy',
      color: 'text-amber-700',
      background: 'bg-amber-50'
    }
  ]);

  // Calculate event countdown
  getDaysRemaining(eventDate: string): string {
    const [year, month, day] = eventDate.split('-').map(Number);

    const today = new Date();

    const currentDate = Date.UTC(
      today.getFullYear(),
      today.getMonth(),
      today.getDate()
    );

    const targetDate = Date.UTC(year, month - 1, day);
    const days = Math.round((targetDate - currentDate) / 86400000);

    if (days === 0) return 'Today';
    if (days === 1) return 'Tomorrow';
    if (days < 0) return 'Celebrated';

    return `${days} days to go`;
  }
}