import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RoletypesAddupdate } from './roletypes-addupdate';

describe('RoletypesAddupdate', () => {
  let component: RoletypesAddupdate;
  let fixture: ComponentFixture<RoletypesAddupdate>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RoletypesAddupdate],
    }).compileComponents();

    fixture = TestBed.createComponent(RoletypesAddupdate);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
