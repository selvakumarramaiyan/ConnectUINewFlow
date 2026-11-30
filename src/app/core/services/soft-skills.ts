
import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';

import {
  ServiceResultInfo,
  SoftSkillsProcess,
  SoftSkillsProcessRequest,
  SoftSkillsProcessSaveResponse,
  SoftSkillsModule,
  SoftSkillsModuleRequest,
  SoftSkillsModuleSaveResponse,
  SoftSkillsSubprocess,
  SoftSkillsSubprocessRequest,
  SoftSkillsSubprocessSaveResponse,
  SoftSkillsSlide
} from '../../features/learn-hub/soft-skills/models/soft-skills.model';
import { SoftSkillsSidebarRecord } from '../../layouts/data/soft-skills-sidebar.mapper';
import { SoftSkillsVideoDetails, VideoCompletionProgress, VideoHeartbeatRequest, VideoPlaybackToken, VideoPlaybackValidation, VideoTokenRequest } from '../../features/learn-hub/soft-skills/models/soft-skills-video.model';

@Injectable({
  providedIn: 'root'
})
export class SoftSkillsService {

  private readonly http = inject(HttpClient);

  private readonly apiUrl =
    `${environment.apiBaseUrl.replace(/\/+$/, '')}/api/SoftSkills`;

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
      `${this.apiUrl}/processes/save`,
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
      `${this.apiUrl}/modules/save`,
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
      `${this.apiUrl}/subprocesses/save`,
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

}
