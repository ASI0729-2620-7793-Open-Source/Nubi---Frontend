import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE } from '../../shared/infrastructure/api-base';

/** Datos ya agregados que alimentan los gráficos del reporte. */
export interface ReportData {
  profileId: number;
  childName: string;
  windowDays: number;
  fromDay: string;
  toDay: string;
  generatedAt: string;
  emotions: Record<string, number>;
  sensory: Record<string, number>;
  activities: Record<string, number>;
  evolution: Record<string, number>;
  moodTotal: number;
  sosTotal: number;
  calmTotal: number;
  recordsTotal: number;
}

export interface ReportShareResult {
  email: string;
  childName: string;
  windowDays: number;
  sent: boolean;
}

/** /api/v1/profiles/{id}/reports — reportes de progreso en PDF. */
@Injectable({ providedIn: 'root' })
export class ReportApi {
  private readonly http = inject(HttpClient);

  preview(profileId: number, days: number): Observable<ReportData> {
    return this.http.get<ReportData>(this.base(profileId), { params: { days } });
  }

  /** Descarga el PDF como blob para poder guardarlo o compartirlo desde el navegador. */
  download(profileId: number, days: number): Observable<Blob> {
    return this.http.get(`${this.base(profileId)}/pdf`, {
      params: { days },
      responseType: 'blob',
    });
  }

  /** Envía el PDF por correo a la dirección indicada. */
  share(
    profileId: number,
    payload: { email: string; name?: string; days: number },
  ): Observable<ReportShareResult> {
    return this.http.post<ReportShareResult>(`${this.base(profileId)}/share`, payload);
  }

  private base(profileId: number): string {
    return `${API_BASE}/profiles/${profileId}/reports`;
  }
}
