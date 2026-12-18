import {
  Component,
  AfterViewInit,
  ViewEncapsulation,
  OnInit,
  ViewChild,
  ElementRef,
  inject,
  HostListener,
  NgZone
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { tags } from '../model/ghomodel';
import { GHOService } from '../services/ghoServices';

import { GeolocationService } from '../services/geolocationService';
declare var google: any;

@Component({
  selector: 'speciality-care',
  templateUrl: './speciality-care.html',
  standalone: true,
  imports: [CommonModule, FormsModule],
  styleUrls: ['./speciality-care.css'],
  encapsulation: ViewEncapsulation.None
})
export class SpecialityCare implements AfterViewInit, OnInit {
  @HostListener('document:click', ['$event'])
  // private geo = inject(GeolocationService);
  // private zone = inject(NgZone);

  // handleOutsideClick(event: MouseEvent) {
  //   if (!(event.target as HTMLElement).closest('.sf')) {
  //     this.showSuggestions = false;
  //     this.showDoctorSuggestions = false;
  //     this.closeLocationDropdown();
  //   }
  // }

  private geo = inject(GeolocationService);
  private zone = inject(NgZone);

  @HostListener('document:click', ['$event'])
  handleOutsideClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;

    if (!target.closest('.sf')) {
      this.showSuggestions = false;
      this.showDoctorSuggestions = false;
      this.closeLocationDropdown();
    }
  }

  private closeLocationDropdown(): void {
    if (this.locationInput?.nativeElement) {
      this.locationInput.nativeElement.blur();
    }
  }

  @ViewChild('locationInput') locationInput!: ElementRef;

  searchText: string = '';
  facility: string = '';
  selectedLocation: any = {
    city: '',
    state: '',
    country: '',
    latitude: null,
    longitude: null
  };

  tv: tags[] = [];
  conditionList: any[] = [];
  doctorList: any[] = [];
  filteredDoctors: any[] = [];
  selectedDoctor: any = null;
  filteredConditions: any[] = [];
  showDoctorSuggestions = false;
  doctorSearchTimeout: any;
  showSuggestions = false;
  isLoadingDoctors = false;
  isLoadingConditions = false;
  selectedCondition: any = null;
  specialties: any[] = [];
  srv = inject(GHOService);

  PER_PAGE = 9;
  MOB_LIMIT = 5;
  page = 1;
  total = Math.ceil(this.specialties.length / this.PER_PAGE);

  ICON = '/deco-briefcase.svg';

  getConditionList() {
    this.isLoadingConditions = true;

    this.tv = [{ T: 'c10', V: '10' }];

    this.srv.getdata('lists', this.tv).subscribe({
      next: (r) => {
        this.isLoadingConditions = false;

        if (r.Status === 1 && r.Data?.length > 0) {
          const rawList = r.Data[0];

          this.conditionList = rawList;
          this.filteredConditions = [...this.conditionList];

          this.specialties = this.conditionList.map((item: any) => {
            const tagList = item.Tags
              ? item.Tags.split(',').map((t: string) => t.trim())
              : [];

            return {
              id: item.SpecialtyID,
              name: item.SpecialtyName,
              title: item.Specialty,
              desc: item.BodyFunction || item.Condition || 'No description available',
              tags: tagList
            };
          });

          this.total = Math.ceil(this.specialties.length / this.PER_PAGE);
          this.renderDesktop();
          this.renderMobile();
        }
      },
      error: (e) => {
        console.error('Conditions API failed:', e);
        this.isLoadingConditions = false;
      }
    });
  }

  goToSpeciality(s: any): void {
    const params = new URLSearchParams({
      tenantId: s.id,
      type: 'Speciality',
      name: s.name
    });

    window.location.href =
      `https://portal.prx.care/schedule-appointment?${params.toString()}`;
  }

  get isSearchEnabled(): boolean {
    return !!(this.selectedCondition || this.selectedDoctor);
  }

  getDoctorList() {
    this.isLoadingDoctors = true;
    this.tv = [
      { T: 'dk1', V: this.facility },
      { T: 'dk2', V: this.selectedLocation?.city || '' },
      { T: 'c10', V: '14' }
    ];

    this.srv.getdata('lists', this.tv).subscribe({
      next: (r) => {
        this.isLoadingDoctors = false;
        if (r.Status === 1 && r.Data?.length > 0) {
          this.doctorList = r.Data[0];
          this.filteredDoctors = this.doctorList;
          this.showDoctorSuggestions = true;
        } else {
          this.filteredDoctors = [];
          this.showDoctorSuggestions = false;
        }
      },
      error: (e) => {
        console.error('Doctors API failed:', e);
        this.isLoadingDoctors = false;
        this.filteredDoctors = [];
        this.showDoctorSuggestions = false;
      }
    });
  }

  onDoctorFocus(): void {
    this.closeLocationDropdown();

    this.showSuggestions = false;

    if (!this.doctorList.length) {
      this.getDoctorList();
    }

    this.filteredDoctors = [...this.doctorList];
    this.showDoctorSuggestions = true;
  }

  onLocationFocus(): void {
    this.showSuggestions = false;
    this.showDoctorSuggestions = false;
  }

  onDoctorInput(): void {
    const value = this.facility?.trim();

    if (!value) {
      this.filteredDoctors = [];
      this.showDoctorSuggestions = false;
      return;
    }

    clearTimeout(this.doctorSearchTimeout);

    this.doctorSearchTimeout = setTimeout(() => {
      this.getDoctorList();
    }, 400);
  }

  selectDoctor(doc: any): void {
    this.facility = doc.Name;
    this.selectedDoctor = doc;
    this.showDoctorSuggestions = false;
  }

  onConditionFocus(): void {
    this.closeLocationDropdown();

    this.showDoctorSuggestions = false;

    if (!this.conditionList.length && !this.isLoadingConditions) {
      this.getConditionList();
    }

    this.filteredConditions = [...this.conditionList];
    this.showSuggestions = true;
  }

  onConditionInput(): void {
    const value = this.searchText?.toLowerCase() || '';

    this.filteredConditions = this.conditionList.filter((item: any) =>
      item.SpecialtyName?.toLowerCase().includes(value) ||
      item.BodyParts?.toLowerCase().includes(value) ||
      item.Condition?.toLowerCase().includes(value) ||
      item.BodyFunction?.toLowerCase().includes(value)
    );

    this.showSuggestions = true;
  }

  selectCondition(item: any): void {
    this.searchText = item.SpecialtyName;
    this.selectedCondition = item;
    this.showSuggestions = false;
  }

  ngOnInit(): void {
    (window as any).specialityClick = (id: number, name: string) => {
      const params = new URLSearchParams({
        tenantId: id.toString(),
        type: 'Speciality',
        name: name
      });

      window.location.href =
        `https://portal.prx.care/schedule-appointment?${params.toString()}`;
    };

    this.getConditionList();

    const stored = sessionStorage.getItem('userLocation');

    if (stored) {
      try {
        const parsed = JSON.parse(stored);

        if (parsed && parsed.city) {
          this.selectedLocation = parsed;
        }
      } catch (e) {
        console.error('Invalid stored location');
      }
    }
  }

  async ngAfterViewInit(): Promise<void> {
    this.renderDesktop();
    this.renderMobile();

    try {
      await this.geo.waitForGoogle();
      this.initAutocomplete();
    } catch (e) {
      console.warn('Google Maps not available:', e);
    }

    if (!this.selectedLocation?.city) {
      this.loadCurrentLocation();
    }
  }
  async loadCurrentLocation(): Promise<void> {
    try {
      const loc = await this.geo.getFullLocation();
      this.zone.run(() => {
        this.selectedLocation = {
          city: loc.city, state: loc.state, country: loc.country,
          latitude: loc.latitude, longitude: loc.longitude
        };
        sessionStorage.setItem('userLocation', JSON.stringify(this.selectedLocation));
        this.doctorList = [];
        this.filteredDoctors = [];
      });
    } catch (err) {
      console.warn('Could not get current location', err);
    }
  }

  initAutocomplete(): void {
    const autocomplete = new google.maps.places.Autocomplete(
      this.locationInput.nativeElement,
      {
        types: []
      }
    );

    autocomplete.addListener('place_changed', () => {
      const place = autocomplete.getPlace();
      if (!place.geometry) return;

      let city = '';
      let sublocality = '';
      let district = '';
      let state = '';
      let country = '';

      place.address_components?.forEach((comp: any) => {
        if (comp.types.includes('sublocality') || comp.types.includes('sublocality_level_1')) {
          sublocality = comp.long_name;
        }

        if (comp.types.includes('locality')) {
          city = comp.long_name;
        }

        if (comp.types.includes('administrative_area_level_3')) {
          district = comp.long_name;
        }

        if (comp.types.includes('administrative_area_level_1')) {
          state = comp.long_name;
        }

        if (comp.types.includes('country')) {
          country = comp.long_name;
        }
      });

      if (!city) {
        city = district || place.name;
      }
      const finalCity = sublocality || city || district || place.name;

      this.selectedLocation = {
        city: finalCity,
        district,
        state,
        country,
        latitude: place.geometry.location.lat(),
        longitude: place.geometry.location.lng()
      };

      sessionStorage.setItem('userLocation', JSON.stringify(this.selectedLocation));

      this.locationInput.nativeElement.blur();

      this.doctorList = [];
      this.filteredDoctors = [];
      this.getDoctorList();
    });
  }

  cardHTML(s: any): string {
    const safeName = encodeURIComponent(s.name);

    const tagsHtml = s.tags.map((t: string, i: number) =>
      `<span class="tag">${t}</span>${i < s.tags.length - 1 ? '<span class="tag-sep">•</span>' : ''}`
    ).join('');

    return `<article class="card" onclick="window.specialityClick(${s.id}, decodeURIComponent('${safeName}'))">
      <div class="card__ico">
        <img src="${this.ICON}" alt="icon">
      </div>
      <h3 class="card__title">${s.title}</h3>
      <p class="card__desc">${s.desc}</p>
      <div class="card__tags">${tagsHtml}</div>
    </article>`;
  }

  renderDesktop(): void {
    const start = (this.page - 1) * this.PER_PAGE;
    const grid = document.getElementById('desktopGrid');
    if (!grid) return;

    grid.innerHTML = this.specialties
      .slice(start, start + this.PER_PAGE)
      .map(s => this.cardHTML(s))
      .join('');

    const pn = document.getElementById('pageNums');
    if (!pn) return;

    pn.innerHTML = '';

    for (let p = 1; p <= this.total; p++) {
      const btn = document.createElement('button');
      btn.className = 'pag__num' + (p === this.page ? ' active' : '');
      btn.textContent = p.toString();

      btn.onclick = () => {
        this.page = p;
        this.renderDesktop();
      };

      pn.appendChild(btn);
    }
  }

  renderMobile(): void {
    const mob = document.getElementById('mobileGrid');
    if (!mob) return;

    mob.innerHTML = this.specialties
      .slice(0, this.MOB_LIMIT)
      .map(s => this.cardHTML(s))
      .join('');
  }

  prevPage(): void {
    if (this.page > 1) {
      this.page--;
      this.renderDesktop();
    }
  }

  nextPage(): void {
    if (this.page < this.total) {
      this.page++;
      this.renderDesktop();
    }
  }

  doSearch(): void {
    const searchData = {
      type: this.selectedDoctor ? this.selectedDoctor.Entity : 'Speciality',
      doctor: this.selectedDoctor
        ? { id: this.selectedDoctor.ID, name: this.selectedDoctor.Name, entity: this.selectedDoctor.Entity }
        : null,
      speciality: this.selectedCondition
        ? { id: this.selectedCondition.SpecialtyID, name: this.selectedCondition.SpecialtyName }
        : null,
      location: {
        city: this.selectedLocation?.city || '',
        state: this.selectedLocation?.state || '',
        latitude: this.selectedLocation?.latitude,
        longitude: this.selectedLocation?.longitude
      }
    };

    window.location.href =
      `https://portal.prx.care/auth/sign-in?search=${encodeURIComponent(JSON.stringify(searchData))}`;
  }

  private resetFields(): void {
    this.searchText = '';
    this.facility = '';
    this.selectedCondition = null;
    this.selectedDoctor = null;
    this.filteredConditions = [];
    this.filteredDoctors = [];
    this.showSuggestions = false;
    this.showDoctorSuggestions = false;
  }
}