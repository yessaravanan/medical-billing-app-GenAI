import { Injectable } from '@angular/core';

export interface FormattedResponse {
  text: string;
  isTable: boolean;
  originalLength: number;
  formattedLength: number;
  isHtmlTable?: boolean; // Flag to indicate if this is an HTML table
  htmlTable?: string; // Optional HTML table version
}

@Injectable({
  providedIn: 'root'
})
export class ResponseFormatterService {

  constructor() {}

  /**
   * Enforce character limit on text responses
   */
  formatTextResponse(text: string, maxChars: number = 2000): string {
    if (text.length <= maxChars) {
      return text;
    }
    
    // Try to truncate at word boundary
    const truncated = text.substring(0, maxChars);
    const lastSpace = truncated.lastIndexOf(' ');
    
    if (lastSpace > maxChars * 0.8) {
      return truncated.substring(0, lastSpace) + '...';
    }
    
    return truncated + '...';
  }

  /**
   * Convert data array to table format
   */
  formatAsTable(data: any[], headers: string[], maxRows: number = 10): string {
    if (!data || data.length === 0) {
      return 'No data available';
    }

    // Limit rows for mobile display
    const limitedData = data.slice(0, maxRows);
    
    // Create table header with better formatting
    let table = '| ' + headers.join(' | ') + ' |\n';
    table += '|' + headers.map(() => '---').join('|') + '|\n';
    
    // Add data rows with better formatting
    limitedData.forEach(row => {
      const values = headers.map(header => {
        const value = this.getNestedValue(row, header);
        return this.formatCellValue(value);
      });
      table += '| ' + values.join(' | ') + ' |\n';
    });
    
    if (data.length > maxRows) {
      table += `\n*Showing first ${maxRows} of ${data.length} records*`;
    }
    
    return table;
  }

  /**
   * Detect if content should be formatted as table
   */
  shouldBeTable(content: string): boolean {
    // Check if content is already a markdown table
    if (content.includes('|') && content.includes('---')) {
      return false; // Already formatted as table
    }
    
    // Only detect unformatted data that needs table formatting
    const tableIndicators = [
      'bills:', 'payments:', 'customers:', 'vendors:', 'exceptions:',
      'total:', 'count:', 'amount:', 'revenue:', 'collected:',
      'status:', 'active:', 'pending:', 'overdue:'
    ];
    
    const lowerContent = content.toLowerCase();
    const hasIndicators = tableIndicators.some(indicator => lowerContent.includes(indicator));
    
    // Only format as table if it has indicators AND is not already formatted
    return hasIndicators && !content.includes('|');
  }

  /**
   * Check if content should be formatted as HTML table
   */
  shouldUseHtmlTable(content: string): boolean {
    // Check for specific patterns that benefit from HTML tables
    const htmlTableIndicators = [
      'year', 'month', 'quarter', 'revenue', 'payment', 'bill', 'customer', 'vendor',
      'amount', 'total', 'count', 'percentage', 'growth', 'trend', 'analytics',
      'breakdown', 'summary', 'report', 'statistics', 'metrics'
    ];
    
    const lowerContent = content.toLowerCase();
    const hasIndicators = htmlTableIndicators.some(indicator => lowerContent.includes(indicator));
    
    // Use HTML tables for financial data, analytics, and reports
    return hasIndicators && (content.includes('$') || content.includes('%') || content.includes('|'));
  }

  /**
   * Auto-format statistics as tables
   */
  autoFormatStatistics(response: string): FormattedResponse {
    const originalLength = response.length;
    let formattedText = response;
    let isTable = false;

    // Check if response contains statistics that should be tabular
    if (this.shouldBeTable(response)) {
      // Try to extract structured data and format as table
      const tableData = this.extractTableData(response);
      if (tableData.length > 0) {
        try {
          // Check if we should use HTML table for better presentation
          if (this.shouldUseHtmlTable(response)) {
            const headers = tableData[0] ? Object.keys(tableData[0]) : [];
            const htmlTable = this.formatAsHtmlTable(tableData, headers, 'Analytics Summary');
            formattedText = htmlTable;
            isTable = true;
            return {
              text: formattedText,
              isTable: true,
              originalLength,
              formattedLength: formattedText.length,
              isHtmlTable: true
            };
          } else {
            formattedText = this.formatAsTable(tableData, tableData[0] ? Object.keys(tableData[0]) : []);
            isTable = true;
          }
        } catch (error) {
          // If table formatting fails, use original response
          console.warn('Table formatting failed, using original response:', error);
          formattedText = response;
          isTable = false;
        }
      } else {
        // If no table data can be extracted, use original response
        formattedText = response;
        isTable = false;
      }
    }

    // Apply character limit if not a table
    if (!isTable) {
      formattedText = this.formatTextResponse(formattedText);
    }

    // Final fallback: if formatted text is empty or malformed, use original
    if (!formattedText || formattedText.trim().length === 0) {
      formattedText = response;
      isTable = false;
    }

    return {
      text: formattedText,
      isTable,
      originalLength,
      formattedLength: formattedText.length
    };
  }

  /**
   * Extract structured data from text for table formatting
   */
  private extractTableData(text: string): any[] {
    const data: any[] = [];
    const lines = text.split('\n');
    
    for (const line of lines) {
      // Look for bullet points with data
      if (line.includes('•') || line.includes('-')) {
        const match = line.match(/[•-]\s*(.+?):\s*(.+)/);
        if (match) {
          const key = match[1].trim();
          const value = match[2].trim();
          
          // Only add if we have meaningful data
          if (key && value && key.length > 0 && value.length > 0) {
            // Try to parse numeric values
            const numericValue = this.parseNumericValue(value);
            
            data.push({
              metric: key,
              value: numericValue !== null ? numericValue : value,
              display: value
            });
          }
        }
      }
    }
    
    // Only return data if we have at least 2 meaningful entries
    return data.length >= 2 ? data : [];
  }

  /**
   * Get nested object value by path
   */
  private getNestedValue(obj: any, path: string): any {
    return path.split('.').reduce((current, key) => current?.[key], obj);
  }

  /**
   * Format cell value for table display
   */
  private formatCellValue(value: any): string {
    if (value === null || value === undefined) {
      return '-';
    }
    
    if (typeof value === 'number') {
      // Format numbers with proper locale and currency if it looks like money
      if (value > 100) {
        return `$${value.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
      }
      return value.toLocaleString();
    }
    
    if (typeof value === 'string') {
      // Truncate long strings but preserve important info
      if (value.length > 25) {
        return value.substring(0, 22) + '...';
      }
      return value;
    }
    
    return String(value);
  }

  /**
   * Parse numeric values from text
   */
  private parseNumericValue(text: string): number | null {
    // Remove currency symbols and commas
    const cleaned = text.replace(/[$,\s]/g, '');
    const number = parseFloat(cleaned);
    return isNaN(number) ? null : number;
  }

  /**
   * Format financial data as table
   */
  formatFinancialTable(data: any[], title: string = 'Financial Summary'): string {
    if (!data || data.length === 0) {
      return `**${title}**\n\nNo data available`;
    }

    const headers = ['Metric', 'Value', 'Count'];
    const tableData = data.map(item => ({
      metric: item.name || item.label || 'Unknown',
      value: this.formatCurrency(item.value || item.amount || 0),
      count: item.count || item.quantity || 0
    }));

    return `**${title}**\n\n${this.formatAsTable(tableData, headers)}`;
  }

  /**
   * Format currency values
   */
  private formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2
    }).format(amount);
  }

  /**
   * Debug method to show formatting preview
   */
  previewFormatting(originalText: string): any {
    const result = this.autoFormatStatistics(originalText);
    
    return {
      original: originalText,
      formatted: result.text,
      isTable: result.isTable,
      lengthReduction: result.originalLength - result.formattedLength,
      characterLimit: result.formattedLength <= 2000
    };
  }

  /**
   * Format data as HTML table with CSS classes (Angular-safe)
   */
  formatAsHtmlTable(data: any[], headers: string[], title?: string, maxRows: number = 10): string {
    if (!data || data.length === 0) {
      return title ? `<div class="html-table-wrapper"><h3>${title}</h3><p>No data available</p></div>` : '<p>No data available</p>';
    }

    // Limit rows for mobile display
    const limitedData = data.slice(0, maxRows);
    
    let html = '<div class="html-table-wrapper">';
    
    // Add title if provided
    if (title) {
      html += `<h3>${title}</h3>`;
    }
    
    // Create HTML table with CSS classes
    html += '<table><thead><tr>';
    
    // Add headers
    headers.forEach(header => {
      html += `<th>${this.escapeHtml(header)}</th>`;
    });
    
    html += '</tr></thead><tbody>';
    
    // Add data rows
    limitedData.forEach((row) => {
      html += '<tr>';
      
      headers.forEach(header => {
        const value = this.getNestedValue(row, header);
        const formattedValue = this.formatEnhancedCellValue(value, header);
        html += `<td>${this.escapeHtml(String(formattedValue))}</td>`;
      });
      
      html += '</tr>';
    });
    
    html += '</tbody></table>';
    
    // Add summary if data was limited
    if (data.length > maxRows) {
      html += `<p>Showing first ${maxRows} of ${data.length} records</p>`;
    }
    
    html += '</div>';
    
    return html;
  }

  /**
   * Escape HTML to prevent XSS
   */
  private escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  /**
   * Create enhanced table with better formatting and styling
   */
  formatEnhancedTable(data: any[], headers: string[], title?: string, maxRows: number = 10): string {
    if (!data || data.length === 0) {
      return title ? `**${title}**\n\nNo data available` : 'No data available';
    }

    // Limit rows for mobile display
    const limitedData = data.slice(0, maxRows);
    
    // Create enhanced table with better formatting
    let table = '';
    
    if (title) {
      table += `**${title}**\n\n`;
    }
    
    // Create table header with better alignment
    table += '| ' + headers.join(' | ') + ' |\n';
    table += '|' + headers.map(() => '---').join('|') + '|\n';
    
    // Add data rows with enhanced formatting
    limitedData.forEach((row, index) => {
      const values = headers.map(header => {
        const value = this.getNestedValue(row, header);
        return this.formatEnhancedCellValue(value, header);
      });
      table += '| ' + values.join(' | ') + ' |\n';
    });
    
    // Add summary if data was limited
    if (data.length > maxRows) {
      table += `\n*Showing first ${maxRows} of ${data.length} records*`;
    }
    
    return table;
  }

  /**
   * Format cell value with enhanced styling
   */
  private formatEnhancedCellValue(value: any, header: string): string {
    if (value === null || value === undefined) {
      return '-';
    }
    
    if (typeof value === 'number') {
      // Enhanced number formatting based on header context
      if (header.toLowerCase().includes('amount') || header.toLowerCase().includes('price') || header.toLowerCase().includes('total')) {
        return `$${value.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
      }
      if (header.toLowerCase().includes('count') || header.toLowerCase().includes('number')) {
        return value.toLocaleString();
      }
      return value.toLocaleString();
    }
    
    if (typeof value === 'string') {
      // Enhanced string formatting
      if (header.toLowerCase().includes('date')) {
        // Try to format dates
        const date = new Date(value);
        if (!isNaN(date.getTime())) {
          return date.toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'short', 
            day: 'numeric' 
          });
        }
      }
      
      // Truncate long strings but preserve important info
      if (value.length > 30) {
        return value.substring(0, 27) + '...';
      }
      return value;
    }
    
    return String(value);
  }
}
