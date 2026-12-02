import { ogPath } from './og';

describe('ogPath', () => {
  it('maps routes to share image files', () => {
    expect(ogPath('/')).toBe('/og/home.png');
    expect(ogPath('/work')).toBe('/og/work.png');
    expect(ogPath('/work/x/?a=1#b')).toBe('/og/work/x.png');
  });
});
