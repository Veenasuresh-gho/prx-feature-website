
import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { ToastService } from '../services/toastService';
import { CountryService } from '../services/country-service';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink
  ],
  templateUrl: './footer.html',
  styleUrl: './footer.css',
})
export class Footer {

  email = '';
  loading = false;

  countryService = inject(CountryService);
  private toast = inject(ToastService);

  navigateExternal(event: MouseEvent, url: string): void {
    event.preventDefault();
    event.stopPropagation();
    window.location.href = url;
  }

  async handleSubscribe() {
    if (!this.email || !this.email.trim()) {
      this.toast.showError(
        'Please enter a valid email.',
        'Error'
      );
      return;
    }
    this.loading = true;
    try {
      await new Promise((resolve) =>
        setTimeout(resolve, 1000)
      );
      this.toast.showSuccess(
        'Successfully subscribed!',
        'Success'
      );
      this.email = '';
    } catch (error) {
      this.toast.showError(
        'Failed to subscribe. Please try again.',
        'Error'
      );
    } finally {
      this.loading = false;
    }
  }
}
