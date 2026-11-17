import { Component, Input } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';

@Component({
  selector: 'app-client-demographics', standalone: true,
  imports: [ReactiveFormsModule], templateUrl: './client-demographics.html'
})
export class ClientDemographics {
  @Input({ required: true }) form!: FormGroup;
}
