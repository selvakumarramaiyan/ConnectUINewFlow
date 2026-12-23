
import { Component, forwardRef, Input } from '@angular/core';
import { FormsModule, ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { DatePickerModule } from 'primeng/datepicker';

// -------------------- GLOBAL DATE TIME PICKER --------------------
@Component({
  selector: 'app-date-time-picker',
  standalone: true,
  imports: [FormsModule, DatePickerModule],
  templateUrl: './date-time-picker.html',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => DateTimePicker),
      multi: true
    }
  ]
})
export class DateTimePicker implements ControlValueAccessor {
  @Input() datePlaceholder = 'Select date';
  @Input() timePlaceholder = 'Select time';

  value: Date | null = null;
  disabled = false;

  private onChange: (value: Date | null) => void = () => { };
  private onTouched: () => void = () => { };

  // -------------------- WRITE FORM VALUE --------------------
  writeValue(value: Date | null): void {
    this.value = value instanceof Date && !Number.isNaN(value.getTime())
      ? new Date(value)
      : null;
  }

  // -------------------- REGISTER CHANGE --------------------
  registerOnChange(fn: (value: Date | null) => void): void {
    this.onChange = fn;
  }

  // -------------------- REGISTER TOUCHED --------------------
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  // -------------------- DISABLED STATE --------------------
  setDisabledState(disabled: boolean): void {
    this.disabled = disabled;
  }

  // -------------------- DATE CHANGE --------------------
  onDateChange(date: Date | null): void {
    if (this.disabled) return;

    if (!date) {
      this.updateValue(null);
      return;
    }

    const combined = new Date(date);

    if (this.value) {
      combined.setHours(this.value.getHours(), this.value.getMinutes(), 0, 0);
    } else {
      combined.setHours(0, 0, 0, 0);
    }

    this.updateValue(combined);
  }

  // -------------------- TIME CHANGE --------------------
  onTimeChange(time: Date | null): void {
    if (this.disabled || !time || !this.value) return;

    const combined = new Date(this.value);
    combined.setHours(time.getHours(), time.getMinutes(), 0, 0);

    this.updateValue(combined);
  }

  // -------------------- UPDATE REACTIVE FORM --------------------
  private updateValue(value: Date | null): void {
    this.value = value;
    this.onChange(value);
    this.onTouched();
  }
}
