import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { NOTES, noteMeta } from '@content/notes';
import { PROFILE } from '@content/profile';
import type { Note } from '@content/types';
import { RevealDirective } from '@shared/directives/reveal.directive';

/**
 * 05 Notes (FR-47), Home and HomeMobile boards: the three newest notes on desktop, two on mobile.
 * The home page renders this only when a published note exists (rule 6).
 */
@Component({
  selector: 'pf-notes',
  imports: [RevealDirective],
  templateUrl: './notes.component.html',
  styleUrl: './notes.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotesComponent {
  protected readonly copy = PROFILE.notes;
  protected readonly meta = noteMeta;
  /** Overridable for tests. */
  readonly notes = input<Note[]>(NOTES);
  /** /notes: h1, every note, no "All notes" link. */
  readonly page = input(false);
  protected readonly shown = computed(() =>
    this.page() ? this.notes() : this.notes().slice(0, 3),
  );
}
