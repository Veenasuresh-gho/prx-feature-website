import { Injectable } from '@angular/core';

export interface FullLocation {
  latitude: number;
  longitude: number;
  address: string;
  city: string;
  state: string;
  country: string;
  postalCode?: string;
}

declare var google: any;

@Injectable({
  providedIn: 'root'
})
export class GeolocationService {

  waitForGoogle(timeoutMs = 10000): Promise<void> {
    return new Promise((resolve, reject) => {
      const start = Date.now();
      const check = () => {
        if (typeof google !== 'undefined' && google.maps?.Geocoder) {
          resolve();
          return;
        }
        if (Date.now() - start > timeoutMs) {
          reject(new Error('Google Maps not loaded'));
          return;
        }
        setTimeout(check, 100);
      };
      check();
    });
  }

  async getFullLocation(): Promise<FullLocation> {
    await this.waitForGoogle();
    const coords = await this.getCurrentPosition();
    const details = await this.reverseGeocode(coords.latitude, coords.longitude);

    return {
      latitude: coords.latitude,
      longitude: coords.longitude,
      ...details
    };
  }

  private getCurrentPosition(): Promise<{ latitude: number; longitude: number }> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation not supported'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude
        }),
        (err) => reject(err),
        { enableHighAccuracy: true, timeout: 15000 }
      );
    });
  }

  private reverseGeocode(lat: number, lng: number): Promise<any> {
    return new Promise((resolve, reject) => {
      const geocoder = new google.maps.Geocoder();
      geocoder.geocode({ location: { lat, lng } }, (results: any, status: string) => {
        if (status !== 'OK' || !results?.length) {
          reject(new Error('Geocode failed: ' + status));
          return;
        }

        const result = results[0];
        const get = (type: string) =>
          result.address_components.find((c: any) => c.types.includes(type))?.long_name || '';

        resolve({
          address: result.formatted_address,
          city: get('locality') || get('administrative_area_level_2'),
          state: get('administrative_area_level_1'),
          country: get('country'),
          postalCode: get('postal_code')
        });
      });
    });
  }
}