import { Component, OnInit, ViewChild, ElementRef, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { GenaiAssistantComponent } from '../../components/genai-assistant/genai-assistant.component';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    MatIconModule,
    MatSelectModule,
    MatButtonModule,
    MatCheckboxModule,
    GenaiAssistantComponent
  ],
  templateUrl: './landing.html',
  styleUrls: ['./landing.scss']
})
export class LandingComponent implements OnInit, AfterViewInit {
  @ViewChild('paymentChart', { static: false }) paymentChart!: ElementRef<HTMLCanvasElement>;
  
  selectedStatusFilter = 'all';
  selectedChartFilter = 'all';
  filteredInvoices: any[] = [];

  constructor(private router: Router) {}

  sampleInvoices = [
    {
      invoiceNumber: 'INV-001',
      billId: 'bill-1',
      date: '2025-01-15',
      amount: 1250.00,
      status: 'Paid',
      overdueStatus: 'Paid',
      vendorName: 'Dr. Smith Clinic',
      vendorType: 'Medical Practice',
      vendorInitials: 'DS',
      selected: false
    },
    {
      invoiceNumber: 'INV-002',
      billId: 'bill-2',
      date: '2025-01-14',
      amount: 850.00,
      status: 'Pending',
      overdueStatus: 'Pending',
      vendorName: 'ABC Hospital',
      vendorType: 'Hospital',
      vendorInitials: 'AH',
      selected: false
    },
    {
      invoiceNumber: 'INV-003',
      billId: 'bill-3',
      date: '2025-01-13',
      amount: 2100.00,
      status: 'Overdue',
      overdueStatus: 'Overdue',
      vendorName: 'City Medical Center',
      vendorType: 'Medical Center',
      vendorInitials: 'CM',
      selected: false
    },
    {
      invoiceNumber: 'INV-004',
      billId: 'bill-4',
      date: '2025-01-12',
      amount: 750.00,
      status: 'Paid',
      overdueStatus: 'Paid',
      vendorName: 'Family Health Clinic',
      vendorType: 'Clinic',
      vendorInitials: 'FH',
      selected: false
    },
    {
      invoiceNumber: 'INV-005',
      billId: 'bill-5',
      date: '2025-01-11',
      amount: 1800.00,
      status: 'Pending',
      overdueStatus: 'Pending',
      vendorName: 'Regional Hospital',
      vendorType: 'Hospital',
      vendorInitials: 'RH',
      selected: false
    },
    {
      invoiceNumber: 'INV-006',
      billId: 'bill-6',
      date: '2025-01-10',
      amount: 950.00,
      status: 'Overdue',
      overdueStatus: 'Overdue',
      vendorName: 'Specialty Clinic',
      vendorType: 'Specialty',
      vendorInitials: 'SC',
      selected: false
    },
    {
      invoiceNumber: 'INV-007',
      date: '2025-01-09',
      amount: 1400.00,
      status: 'Paid',
      overdueStatus: 'Paid',
      vendorName: 'Community Health',
      vendorType: 'Community',
      vendorInitials: 'CH'
    },
    {
      invoiceNumber: 'INV-008',
      date: '2025-01-08',
      amount: 1100.00,
      status: 'Pending',
      overdueStatus: 'Pending',
      vendorName: 'Metro Medical',
      vendorType: 'Medical Group',
      vendorInitials: 'MM',
      selected: false
    }
  ];

  ngOnInit(): void {
    // Component initialization
    this.filteredInvoices = [...this.sampleInvoices];
  }

  onStatusFilterChange(event: any): void {
    this.selectedStatusFilter = event.value;
    this.filterInvoices();
  }

  private filterInvoices(): void {
    if (this.selectedStatusFilter === 'all') {
      this.filteredInvoices = [...this.sampleInvoices];
    } else {
      this.filteredInvoices = this.sampleInvoices.filter(invoice => 
        invoice.status.toLowerCase() === this.selectedStatusFilter
      );
    }
  }

  onChartFilterChange(event: any): void {
    this.selectedChartFilter = event.value;
    this.createCharts();
  }

  private getFilteredChartData(): any {
    let filteredInvoices = [...this.sampleInvoices];
    
    if (this.selectedChartFilter === 'paid') {
      filteredInvoices = this.sampleInvoices.filter(invoice => invoice.status.toLowerCase() === 'paid');
    } else if (this.selectedChartFilter === 'pending') {
      filteredInvoices = this.sampleInvoices.filter(invoice => invoice.status.toLowerCase() === 'pending');
    }

    // Group by vendor and sum amounts
    const vendorData = filteredInvoices.reduce((acc: any, invoice: any) => {
      const vendorName = invoice.vendorName;
      if (!acc[vendorName]) {
        acc[vendorName] = 0;
      }
      acc[vendorName] += invoice.amount;
      return acc;
    }, {});

    const labels = Object.keys(vendorData);
    const data = Object.values(vendorData);
    const colors = ['#4CAF50', '#2196F3', '#FF9800', '#9C27B0', '#607D8B', '#3F51B5', '#E91E63', '#795548'];

    // Create short labels to prevent overlapping
    const shortLabels = labels.map(label => this.getShortVendorName(label));

    return {
      labels: shortLabels,
      datasets: [{
        label: 'Payment Amount',
        data: data,
        backgroundColor: colors.slice(0, labels.length),
        borderWidth: 0
      }]
    };
  }

  private getShortVendorName(fullName: string): string {
    const shortNames: { [key: string]: string } = {
      'Dr. Smith Clinic': 'Dr. Smith',
      'ABC Hospital': 'ABC Hospital',
      'City Medical Center': 'City Medical',
      'Family Health Clinic': 'Family Health',
      'Regional Hospital': 'Regional Hospital',
      'Metro Medical': 'Metro Medical'
    };
    
    return shortNames[fullName] || fullName;
  }

  ngAfterViewInit(): void {
    // Add a delay to ensure the canvas is properly rendered
    setTimeout(() => {
      this.createCharts();
    }, 1000);

    // Recreate chart on window resize
    window.addEventListener('resize', () => {
      setTimeout(() => {
        this.createCharts();
      }, 100);
    });
  }

  private createCharts(): void {
    // Create Payment by Vendor Chart (Bar Chart)
    if (this.paymentChart) {
      const canvas = this.paymentChart.nativeElement;
      const ctx = canvas.getContext('2d');
      
      if (ctx) {
        // Set canvas size with minimum dimensions
        const container = canvas.parentElement;
        if (container) {
          const containerWidth = container.clientWidth || 400;
          const containerHeight = container.clientHeight || 300;
          
          // Set canvas size
          canvas.width = containerWidth;
          canvas.height = containerHeight;
          
          // Set display size for high DPI displays
          canvas.style.width = containerWidth + 'px';
          canvas.style.height = containerHeight + 'px';
        }
        
        // Get filtered data for payment by vendor chart
        const paymentData = this.getFilteredChartData();

        // Simple bar chart implementation
        this.drawBarChart(ctx, paymentData);
      } else {
        console.error('Could not get 2D context from canvas');
      }
    } else {
      console.error('Payment chart canvas not found');
    }
  }

  private drawBarChart(ctx: CanvasRenderingContext2D, data: any): void {
    const canvas = ctx.canvas;
    const width = canvas.width;
    const height = canvas.height;
    const padding = 60;
    const chartWidth = width - 2 * padding;
    const chartHeight = height - 2 * padding;

    // Clear canvas with white background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);

    // Ensure we have valid dimensions
    if (width <= 0 || height <= 0) {
      console.error('Invalid canvas dimensions:', width, height);
      return;
    }

    // Draw bars
    const barWidth = Math.max(20, chartWidth / data.labels.length * 0.6);
    const barSpacing = chartWidth / data.labels.length;
    const maxValue = Math.max(...data.datasets[0].data);

    // Draw Y-axis
    ctx.strokeStyle = '#e0e0e0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padding, padding);
    ctx.lineTo(padding, height - padding);
    ctx.stroke();

    // Draw X-axis
    ctx.beginPath();
    ctx.moveTo(padding, height - padding);
    ctx.lineTo(width - padding, height - padding);
    ctx.stroke();

    data.datasets[0].data.forEach((value: number, index: number) => {
      const barHeight = Math.max(5, (value / maxValue) * chartHeight);
      const x = padding + index * barSpacing + (barSpacing - barWidth) / 2;
      const y = height - padding - barHeight;

      // Draw bar
      ctx.fillStyle = data.datasets[0].backgroundColor[index];
      ctx.fillRect(x, y, barWidth, barHeight);

      // Draw value on top of bar
      ctx.fillStyle = '#333';
      ctx.font = '12px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('$' + value.toLocaleString(), x + barWidth / 2, y - 5);

      // Draw label
      ctx.fillStyle = '#666';
      ctx.font = '11px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(data.labels[index], x + barWidth / 2, height - padding + 15);
    });

    // Draw title
    ctx.fillStyle = '#333';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Payment Amount by Vendor', width / 2, 25);
  }

  private drawPieChart(ctx: CanvasRenderingContext2D, data: any): void {
    const canvas = ctx.canvas;
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = Math.min(centerX, centerY) - 20;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    let currentAngle = 0;
    const total = data.data.reduce((sum: number, value: number) => sum + value, 0);

    data.data.forEach((value: number, index: number) => {
      const sliceAngle = (value / total) * 2 * Math.PI;

      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius, currentAngle, currentAngle + sliceAngle);
      ctx.closePath();
      ctx.fillStyle = data.colors[index];
      ctx.fill();

      currentAngle += sliceAngle;
    });
  }

  // Action button methods
  viewSelectedInvoices(): void {
    const selectedInvoices = this.filteredInvoices.filter(invoice => invoice.selected);
    if (selectedInvoices.length === 0) {
      alert('Please select at least one invoice to view.');
      return;
    }
    console.log('Viewing selected invoices:', selectedInvoices);
    // Navigate to bills page
    this.router.navigate(['/bills']);
  }

  approveSelectedInvoices(): void {
    const selectedInvoices = this.filteredInvoices.filter(invoice => invoice.selected && invoice.status !== 'Paid');
    if (selectedInvoices.length === 0) {
      alert('Please select at least one non-paid invoice to approve.');
      return;
    }
    console.log('Approving selected invoices:', selectedInvoices);
    // Update invoice status to Paid
    selectedInvoices.forEach(invoice => {
      invoice.status = 'Paid';
    });
    // TODO: Implement approval functionality
  }

  denySelectedInvoices(): void {
    const selectedInvoices = this.filteredInvoices.filter(invoice => invoice.selected && invoice.status !== 'Paid');
    if (selectedInvoices.length === 0) {
      alert('Please select at least one non-paid invoice to deny.');
      return;
    }
    console.log('Denying selected invoices:', selectedInvoices);
    // Update invoice status to Denied
    selectedInvoices.forEach(invoice => {
      invoice.status = 'Denied';
    });
    // TODO: Implement denial functionality
  }

  hasNonPaidInvoices(): boolean {
    return this.filteredInvoices.some(invoice => invoice.selected && invoice.status !== 'Paid');
  }

  viewBillDetails(billId: string): void {
    this.router.navigate(['/bills', billId]);
  }
}
