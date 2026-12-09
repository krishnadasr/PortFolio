import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MAGNET_MAX, MagneticDirective, magnetTarget } from './magnetic.directive';

describe('magnetTarget', () => {
  it('never exceeds 6 px', () => {
    expect(magnetTarget(1000, -1000, 100, 28)).toEqual({ x: MAGNET_MAX, y: -MAGNET_MAX });
  });
  it('scales with the distance from the centre', () => {
    const t = magnetTarget(50, 0, 100, 28);
    expect(t.x).toBeCloseTo(3);
    expect(t.y).toBe(0);
  });
});

@Component({ imports: [MagneticDirective], template: '<a pfMagnetic href="#x">x</a>' })
class HostComponent {}

describe('MagneticDirective', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('stays inert without a fine pointer', async () => {
    vi.stubGlobal(
      'matchMedia',
      (q: string) => ({ matches: !q.includes('fine') }) as MediaQueryList,
    );
    const f = TestBed.createComponent(HostComponent);
    await f.whenStable();
    const a = f.nativeElement.querySelector('a') as HTMLElement;
    a.dispatchEvent(new PointerEvent('pointermove', { clientX: 50, pointerType: 'mouse' }));
    expect(a.style.translate).toBe('');
  });

  it('follows a mouse pointer and springs back', async () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('fine') }) as MediaQueryList);
    const f = TestBed.createComponent(HostComponent);
    await f.whenStable();
    const a = f.nativeElement.querySelector('a') as HTMLElement;
    a.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 56 }) as DOMRect;
    a.dispatchEvent(
      new PointerEvent('pointermove', { clientX: 200, clientY: 28, pointerType: 'mouse' }),
    );
    await new Promise((r) => setTimeout(r, 400));
    const x = parseFloat(a.style.translate);
    expect(x).toBeGreaterThan(0);
    expect(x).toBeLessThanOrEqual(MAGNET_MAX);
    a.dispatchEvent(new PointerEvent('pointerleave'));
    // The spring-back is a rAF lerp: poll for its end state instead of assuming a frame count.
    await vi.waitFor(() => expect(a.style.translate).toBe(''), { timeout: 2000, interval: 50 });
    f.destroy();
  });
});
