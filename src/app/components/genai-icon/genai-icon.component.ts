import { Component, Output, EventEmitter, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-genai-icon',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './genai-icon.component.html',
  styleUrls: ['./genai-icon.component.scss']
})
export class GenaiIconComponent {
  @Input() isChatOpen: boolean = false;
  @Output() iconClicked = new EventEmitter<void>();
  
  onIconClick(): void {
    this.iconClicked.emit();
  }
}
