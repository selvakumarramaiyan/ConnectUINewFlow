
import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';

import { SoftSkillsSidebarRecord } from '../../layouts/data/soft-skills-sidebar.mapper';
import { SoftSkillsDashboardResponse, UserLookupDto } from '../../features/learn-hub/soft-skills-dashboard/soft-skills-dashboard';
import { ServiceResultInfo, SoftSkillsModule, SoftSkillsModuleRequest, SoftSkillsModuleSaveResponse, SoftSkillsProcess, SoftSkillsProcessRequest, SoftSkillsProcessSaveResponse, SoftSkillsSlide, SoftSkillsSubprocess, SoftSkillsSubprocessRequest, SoftSkillsSubprocessSaveResponse } from '../../features/learn-hub/training-setting/training-setting';
import { SoftSkillsVideoDetails, VideoCompletionProgress, VideoHeartbeatRequest, VideoPlaybackToken, VideoPlaybackValidation, VideoTokenRequest } from '../../features/learn-hub/soft-skills-tracked-video/soft-skills-tracked-video';

@Injectable({
  providedIn: 'root'
})
export class SoftSkillsService {

  private readonly http = inject(HttpClient);

  private readonly apiUrl = `${environment.apiBaseUrl}/api/SoftSkills`;

  // PROCESS

  getProcesses(): Observable<ServiceResultInfo<SoftSkillsProcess[]>> {
    return this.http.get<ServiceResultInfo<SoftSkillsProcess[]>>(
      `${this.apiUrl}/processes`
    );
  }

  saveProcess(
    request: SoftSkillsProcessRequest
  ): Observable<ServiceResultInfo<SoftSkillsProcessSaveResponse>> {
    return this.http.post<ServiceResultInfo<SoftSkillsProcessSaveResponse>>(
      `${this.apiUrl}/processes`,
      request
    );
  }

  // MODULE

  getModules(): Observable<ServiceResultInfo<SoftSkillsModule[]>> {
    return this.http.get<ServiceResultInfo<SoftSkillsModule[]>>(
      `${this.apiUrl}/modules`
    );
  }

  saveModule(
    request: SoftSkillsModuleRequest
  ): Observable<ServiceResultInfo<SoftSkillsModuleSaveResponse>> {
    return this.http.post<ServiceResultInfo<SoftSkillsModuleSaveResponse>>(
      `${this.apiUrl}/modules`,
      request
    );
  }

  // SUBPROCESS

  getSubprocesses(): Observable<ServiceResultInfo<SoftSkillsSubprocess[]>> {
    return this.http.get<ServiceResultInfo<SoftSkillsSubprocess[]>>(
      `${this.apiUrl}/subprocesses`
    );
  }

  getModulesByProcess(
    processId: number
  ): Observable<ServiceResultInfo<SoftSkillsModule[]>> {
    return this.http.get<ServiceResultInfo<SoftSkillsModule[]>>(
      `${this.apiUrl}/subprocesses/modules/${processId}`
    );
  }

  saveSubprocess(
    request: SoftSkillsSubprocessRequest
  ): Observable<ServiceResultInfo<SoftSkillsSubprocessSaveResponse>> {
    return this.http.post<ServiceResultInfo<SoftSkillsSubprocessSaveResponse>>(
      `${this.apiUrl}/subprocesses`,
      request
    );
  }

  getSidebar(): Observable<
    ServiceResultInfo<SoftSkillsSidebarRecord[]>
  > {
    return this.http.get<
      ServiceResultInfo<SoftSkillsSidebarRecord[]>
    >(`${this.apiUrl}/sidebar`);
  }

  getEmailEtiquetteSlides(): Observable<ServiceResultInfo<SoftSkillsSlide[]>> {
    return this.http.get<ServiceResultInfo<SoftSkillsSlide[]>>(
      `${this.apiUrl}/email-etiquette/slides`
    );
  }

  getUsaIntroductionSlides(): Observable<
    ServiceResultInfo<SoftSkillsSlide[]>
  > {
    return this.http.get<
      ServiceResultInfo<SoftSkillsSlide[]>
    >(`${this.apiUrl}/usa-introduction/slides`);
  }

  deleteProcess(vId: number): Observable<ServiceResultInfo<unknown>> {
    return this.http.delete<ServiceResultInfo<unknown>>(
      `${this.apiUrl}/processes/${vId}`
    );
  }

  deleteModule(vId: number): Observable<ServiceResultInfo<unknown>> {
    return this.http.delete<ServiceResultInfo<unknown>>(
      `${this.apiUrl}/modules/${vId}`
    );
  }

  deleteSubprocess(vId: number): Observable<ServiceResultInfo<unknown>> {
    return this.http.delete<ServiceResultInfo<unknown>>(
      `${this.apiUrl}/subprocesses/${vId}`
    );
  }

  // VIDEO DETAILS
  getVideoDetails(vId: number): Observable<ServiceResultInfo<SoftSkillsVideoDetails>> {
    return this.http.get<
      ServiceResultInfo<SoftSkillsVideoDetails>
    >(`${this.apiUrl}/videos/${vId}`);
  }

  // START PLAYBACK SESSION
  startVideoPlayback(
    vId: number,
    duration: number
  ): Observable<ServiceResultInfo<VideoPlaybackToken>> {
    return this.http.post<
      ServiceResultInfo<VideoPlaybackToken>
    >(
      `${this.apiUrl}/videos/playback/start`,
      { vId, duration }
    );
  }

  // UPDATE PLAYBACK HEARTBEAT
  updateVideoPlayback(
    request: VideoHeartbeatRequest
  ): Observable<ServiceResultInfo<VideoPlaybackValidation>> {
    return this.http.post<
      ServiceResultInfo<VideoPlaybackValidation>
    >(
      `${this.apiUrl}/videos/playback/heartbeat`,
      request
    );
  }

  // COMPLETE PLAYBACK
  completeVideoPlayback(
    request: VideoTokenRequest
  ): Observable<ServiceResultInfo<VideoCompletionProgress>> {
    return this.http.post<
      ServiceResultInfo<VideoCompletionProgress>
    >(
      `${this.apiUrl}/videos/playback/complete`,
      request
    );
  }

  // REGISTER POLICY VIOLATION
  reportVideoViolation(
    request: VideoTokenRequest
  ): Observable<ServiceResultInfo<VideoPlaybackValidation>> {
    return this.http.post<
      ServiceResultInfo<VideoPlaybackValidation>
    >(
      `${this.apiUrl}/videos/playback/violation`,
      request
    );
  }

  // GET COMPLETION PROGRESS
  getVideoProgress(): Observable<
    ServiceResultInfo<VideoCompletionProgress>
  > {
    return this.http.get<
      ServiceResultInfo<VideoCompletionProgress>
    >(
      `${this.apiUrl}/videos/certificate/progress`
    );
  }

  downloadVideoCertificate(): Observable<Blob> {
    return this.http.get(
      `${this.apiUrl}/certificate/download`,
      {
        responseType: 'blob'
      }
    );
  }

  getDashboard(userId?: number): Observable<ServiceResultInfo<SoftSkillsDashboardResponse>> {
    let params = new HttpParams();

    if (userId !== undefined) {
      params = params.set('userId', userId.toString());
    }

    return this.http.get<
      ServiceResultInfo<SoftSkillsDashboardResponse>
    >(
      `${this.apiUrl}/dashboard`,
      { params }
    );
  }

}
