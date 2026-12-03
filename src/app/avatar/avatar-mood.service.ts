import { Injectable, signal } from '@angular/core';

/** Shared expression: the "Hire me" CTAs set `smile` on hover/focus (FR-43). */
@Injectable({ providedIn: 'root' })
export class AvatarMoodService {
  readonly smile = signal(false);
}
