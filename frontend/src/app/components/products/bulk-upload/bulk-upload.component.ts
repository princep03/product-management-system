import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { ProductService } from '@core/services/product.service';
import { BulkUploadResult } from '@core/models';

@Component({
  selector: 'app-bulk-upload',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  templateUrl: './bulk-upload.component.html',
  styleUrl: './bulk-upload.component.css',
})
export class BulkUploadComponent {
  selectedFile: File | null = null;
  uploading = false;
  isDragOver = false;
  error = '';
  result: BulkUploadResult | null = null;

  constructor(private productService: ProductService) {}

  onFileSelect(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.selectedFile = input.files[0];
      this.result = null;
      this.error = '';
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver = true;
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver = false;
    if (event.dataTransfer?.files.length) {
      this.selectedFile = event.dataTransfer.files[0];
      this.result = null;
      this.error = '';
    }
  }

  clearFile(): void {
    this.selectedFile = null;
    this.result = null;
    this.error = '';
  }

  upload(): void {
    if (!this.selectedFile) return;

    this.uploading = true;
    this.error = '';
    this.result = null;

    this.productService.bulkUpload(this.selectedFile).subscribe({
      next: (res) => {
        this.uploading = false;
        this.result = res.data;
        this.selectedFile = null;
      },
      error: (err) => {
        this.uploading = false;
        this.error = err.error?.message || 'Upload failed. Please try again.';
      },
    });
  }

  formatFileSize(bytes: number): string {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
  }
}
