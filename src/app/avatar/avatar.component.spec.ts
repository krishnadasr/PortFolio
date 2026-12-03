import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AvatarComponent, type AvatarState } from './avatar.component';
import { AvatarMoodService } from './avatar-mood.service';
import { SmileDirective } from './smile.directive';
import { MOUTH } from './avatar.config';

@Component({
  imports: [AvatarComponent, SmileDirective],
  template: `<a href="#contact" pfSmile>Hire me</a>
    <div><pf-avatar [state]="state" labelDark="dark" labelLight="light" /></div>`,
})
class HostComponent {
  state: AvatarState = 'idle';
}

describe('AvatarComponent', () => {
  it('smiles while a pfSmile CTA is hovered or focused', async () => {
    const f = TestBed.createComponent(HostComponent);
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    const avatar = el.querySelector('pf-avatar') as HTMLElement;
    const cta = el.querySelector('a') as HTMLElement;
    expect(avatar.dataset['state']).toBe('idle');
    cta.dispatchEvent(new MouseEvent('mouseenter'));
    await f.whenStable();
    expect(avatar.dataset['state']).toBe('smile');
    cta.dispatchEvent(new MouseEvent('mouseleave'));
    await f.whenStable();
    expect(avatar.dataset['state']).toBe('idle');
    cta.dispatchEvent(new FocusEvent('focus'));
    await f.whenStable();
    expect(avatar.dataset['state']).toBe('smile');
    cta.dispatchEvent(new FocusEvent('blur'));
    await f.whenStable();
    expect(avatar.dataset['state']).toBe('idle');
  });

  it('a page pose (confused) wins over the CTA smile', async () => {
    const f = TestBed.createComponent(HostComponent);
    f.componentInstance.state = 'confused';
    TestBed.inject(AvatarMoodService).smile.set(true);
    await f.whenStable();
    expect(
      (f.nativeElement as HTMLElement).querySelector('pf-avatar')?.getAttribute('data-state'),
    ).toBe('confused');
  });

  it('draws the smile path and the config colours', async () => {
    const f = TestBed.createComponent(HostComponent);
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('.av--dark [data-part="smile"]')?.getAttribute('d')).toBe(
      MOUTH.dark.smile,
    );
    expect((el.querySelector('pf-avatar') as HTMLElement).style.getPropertyValue('--av-skin')).toBe(
      '#e7c4a0',
    );
    expect(el.querySelectorAll('[data-part="facial-hair"]')).toHaveLength(0);
  });
});
