import { Component, Input, Output, EventEmitter, forwardRef, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NG_VALUE_ACCESSOR, ControlValueAccessor } from '@angular/forms';

@Component({
  selector: 'app-password-toggle',
  standalone: true,
  imports: [CommonModule, FormsModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => PasswordToggleComponent),
      multi: true
    }
  ],
  templateUrl: './password-toggle.component.html',
  styleUrls: ['./password-toggle.component.scss']
})
export class PasswordToggleComponent implements ControlValueAccessor {
  @Input() placeholder: string = 'Enter password';
  @Input() name: string = 'password';
  
  showPassword = signal<boolean>(false);
  
  private _value: string = '';
  private onChange: (value: string) => void = () => {};
  onTouched: () => void = () => {};

  get value(): string {
    return this._value;
  }

  @Input()
  set value(val: string) {
    if (val !== this._value) {
      this._value = val;
      this.onChange(val);
    }
  }

  @Output() valueChange = new EventEmitter<string>();

  writeValue(value: string): void {
    this._value = value || '';
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  onInputChange(value: string): void {
    this._value = value;
    this.onChange(value);
    this.valueChange.emit(value);
  }

  togglePasswordVisibility(): void {
    this.showPassword.update(val => !val);
  }
}
