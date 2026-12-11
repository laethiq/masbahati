// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { openSheet } from '../src/ui/dom.js';

const press = (el, type) => el.dispatchEvent(new Event(type, { bubbles: true }));

describe('sheets: a tap outside closes them without opening what is underneath', () => {
  beforeEach(() => { document.body.innerHTML = '<div id="app"></div>'; });

  it('stays open on touch and closes on release (click), so the tap is used up by the sheet', () => {
    openSheet('t', () => {});
    const backdrop = document.querySelector('.backdrop');
    press(backdrop, 'pointerdown');
    expect(document.querySelector('.backdrop')).not.toBeNull();
    press(backdrop, 'click');
    expect(document.querySelector('.backdrop')).toBeNull();
  });

  it('stays open when the touch started inside the sheet (a drag that ends outside)', () => {
    openSheet('t', () => {});
    press(document.querySelector('.sheet'), 'pointerdown');
    press(document.querySelector('.backdrop'), 'click');
    expect(document.querySelector('.backdrop')).not.toBeNull();
  });

  it('stays open on a tap inside the sheet', () => {
    openSheet('t', () => {});
    const sheet = document.querySelector('.sheet');
    press(sheet, 'pointerdown');
    press(sheet, 'click');
    expect(document.querySelector('.backdrop')).not.toBeNull();
  });
});
