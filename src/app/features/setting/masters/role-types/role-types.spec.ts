import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RoleTypes } from './role-types';

describe('RoleTypes', () => {
  let component: RoleTypes;
  let fixture: ComponentFixture<RoleTypes>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RoleTypes],
    }).compileComponents();

    fixture = TestBed.createComponent(RoleTypes);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
