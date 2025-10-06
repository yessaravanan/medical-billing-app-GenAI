import { Injectable } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

export interface ParsedResponse {
  html: SafeHtml;
  hasTable: boolean;
  hasList: boolean;
  hasHighlights: boolean;
  summary: string;
  indicator?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AiResponseParserService {

  constructor(private sanitizer: DomSanitizer) {}

  /**
   * Parse AI response text into structured HTML
   */
  parseResponse(text: string): ParsedResponse {
    console.log('🔍 PARSER: Starting to parse response...');
    console.log('🔍 PARSER: Original text length:', text.length);
    
    // Extract the indicator (Gemini/fallback) and preserve it
    const indicatorMatch = text.match(/^(🤖 \*\*Powered by Google Gemini.*?\*\*|🔧 \*\*Fallback Pattern Matching\*\*)\n\n/);
    const indicator = indicatorMatch ? indicatorMatch[1] : '';
    const cleanText = text.replace(/^(🤖 \*\*Powered by Google Gemini.*?\*\*|🔧 \*\*Fallback Pattern Matching\*\*)\n\n/, '');
    console.log('🔍 PARSER: Clean text length:', cleanText.length);
    console.log('🔍 PARSER: Indicator found:', indicator);
    
    let html = this.convertMarkdownToHtml(cleanText);
    console.log('🔍 PARSER: After markdown conversion:', html.substring(0, 100) + '...');
    
    html = this.enhanceTables(html);
    html = this.enhanceLists(html);
    html = this.enhanceHighlights(html);
    // Don't add card structure since we're already in a chat message
    // html = this.addCardStructure(html);
    
    console.log('🔍 PARSER: Final HTML length:', html.length);
    console.log('🔍 PARSER: Final HTML preview:', html.substring(0, 200) + '...');
    
    const hasTable = html.includes('<table') || html.includes('ai-table');
    const hasList = html.includes('<ul') || html.includes('<ol');
    const hasHighlights = html.includes('highlight') || html.includes('important');
    const summary = this.extractSummary(cleanText);

    const result = {
      html: this.sanitizer.bypassSecurityTrustHtml(html),
      hasTable,
      hasList,
      hasHighlights,
      summary,
      indicator
    };
    
    console.log('🔍 PARSER: Final result:', result);
    return result;
  }

  /**
   * Convert basic markdown to HTML
   */
  private convertMarkdownToHtml(text: string): string {
    console.log('🔍 PARSER: Converting markdown to HTML...');
    console.log('🔍 PARSER: Input text:', text.substring(0, 100) + '...');
    
    let result = text
      // Headers
      .replace(/^### (.*$)/gim, '<h3 class="ai-header-3">$1</h3>')
      .replace(/^## (.*$)/gim, '<h2 class="ai-header-2">$1</h2>')
      .replace(/^# (.*$)/gim, '<h1 class="ai-header-1">$1</h1>')
      
      // Bold text
      .replace(/\*\*(.*?)\*\*/g, '<strong class="ai-bold">$1</strong>')
      
      // Italic text
      .replace(/\*(.*?)\*/g, '<em class="ai-italic">$1</em>')
      
      // Code blocks
      .replace(/```([\s\S]*?)```/g, '<pre class="ai-code-block"><code>$1</code></pre>')
      .replace(/`([^`]+)`/g, '<code class="ai-inline-code">$1</code>')
      
      // Tables - Convert markdown tables to HTML tables
      .replace(/\|(.+)\|\s*\n\|[-\s|:]+\|\s*\n((?:\|.+\|\s*\n?)*)/g, (match, header, rows) => {
        console.log('🔍 PARSER: Found table:', match.substring(0, 100) + '...');
        const headerCells = header.split('|').map((cell: string) => cell.trim()).filter((cell: string) => cell);
        const rowLines = rows.trim().split('\n').filter((line: string) => line.trim());
        
        // Check if table has too many columns for mobile viewing
        const isWideTable = headerCells.length > 4;
        const tableClass = isWideTable ? 'ai-table ai-table-compact' : 'ai-table';
        
        let tableHtml = `<div class="ai-table-container ${isWideTable ? 'ai-table-compact' : ''}"><div class="ai-table-wrapper"><table class="${tableClass}">`;
        
        // Header row
        tableHtml += '<tr class="ai-table-row">';
        headerCells.forEach((cell: string) => {
          // Clean HTML tags from header content
          const cleanCell = cell.replace(/<[^>]*>/g, '');
          // Truncate long headers (less aggressive with larger window)
          const truncatedCell = cleanCell.length > 25 ? cleanCell.substring(0, 22) + '...' : cleanCell;
          tableHtml += `<th class="ai-table-header" title="${cleanCell}">${truncatedCell}</th>`;
        });
        tableHtml += '</tr>';
        
        // Data rows
        rowLines.forEach((row: string) => {
          const cells = row.split('|').map((cell: string) => cell.trim()).filter((cell: string) => cell);
          if (cells.length > 0) {
            tableHtml += '<tr class="ai-table-row">';
            cells.forEach((cell: string, index: number) => {
              // Clean HTML tags from cell content
              const cleanCell = cell.replace(/<[^>]*>/g, '');
              // Truncate long cell content (less aggressive with larger window)
              const truncatedCell = cleanCell.length > 35 ? cleanCell.substring(0, 32) + '...' : cleanCell;
              const title = cleanCell.length > 35 ? cleanCell : '';
              tableHtml += `<td class="ai-table-cell" title="${title}">${truncatedCell}</td>`;
            });
            tableHtml += '</tr>';
          }
        });
        
        tableHtml += '</table></div></div>';
        console.log('🔍 PARSER: Generated table HTML:', tableHtml.substring(0, 200) + '...');
        return tableHtml;
      })
      
      // Line breaks
      .replace(/\n\n/g, '</p><p class="ai-paragraph">')
      .replace(/\n/g, '<br class="ai-line-break">')
      
      // Wrap in paragraph if not already wrapped
      .replace(/^(?!<[h1-6]|<p|<ul|<ol|<table|<pre|<div)/gm, '<p class="ai-paragraph">')
      .replace(/(?<!>)$/gm, '</p>');
    
    console.log('🔍 PARSER: Markdown conversion result:', result.substring(0, 200) + '...');
    return result;
  }

  /**
   * Enhance tables with modern styling
   */
  private enhanceTables(html: string): string {
    // Only enhance tables that don't already have our classes
    return html.replace(
      /<table(?!.*class="ai-table")/g,
      '<table class="ai-table"'
    ).replace(
      /<th(?!.*class="ai-table-header")/g,
      '<th class="ai-table-header"'
    ).replace(
      /<td(?!.*class="ai-table-cell")/g,
      '<td class="ai-table-cell"'
    );
  }

  /**
   * Enhance lists with modern styling
   */
  private enhanceLists(html: string): string {
    return html
      .replace(/<ul([^>]*)>/g, '<ul class="ai-list ai-list-unordered"$1>')
      .replace(/<ol([^>]*)>/g, '<ol class="ai-list ai-list-ordered"$1>')
      .replace(/<li([^>]*)>/g, '<li class="ai-list-item"$1>');
  }

  /**
   * Enhance highlights and important text
   */
  private enhanceHighlights(html: string): string {
    return html
      .replace(/\*\*(.*?)\*\*/g, '<span class="ai-highlight">$1</span>')
      .replace(/💰|📊|📈|📉|⚠️|✅|❌|🔍|💡|🎯|📋|📝/g, '<span class="ai-emoji">$&</span>');
  }

  /**
   * Add card structure to the response
   */
  private addCardStructure(html: string): string {
    return `
      <div class="ai-response-card">
        <div class="ai-response-header">
          <div class="ai-response-icon">🤖</div>
          <div class="ai-response-title">AI Assistant Response</div>
        </div>
        <div class="ai-response-content">
          ${html}
        </div>
        <div class="ai-response-footer">
          <div class="ai-response-timestamp">${new Date().toLocaleTimeString()}</div>
        </div>
      </div>
    `;
  }

  /**
   * Extract summary from response text
   */
  private extractSummary(text: string): string {
    // Extract first sentence or first 100 characters
    const firstSentence = text.split('.')[0];
    if (firstSentence.length <= 100) {
      return firstSentence + '.';
    }
    return text.substring(0, 100) + '...';
  }

  /**
   * Parse specific response types
   */
  parseTableResponse(text: string): SafeHtml {
    const tableMatch = text.match(/\|.*\|/g);
    if (!tableMatch) return this.sanitizer.bypassSecurityTrustHtml(text);

    const rows = tableMatch.map(row => 
      row.split('|').slice(1, -1).map(cell => cell.trim())
    );

    let tableHtml = '<div class="ai-table-container"><table class="ai-table ai-table-responsive">';
    
    rows.forEach((row, index) => {
      const isHeader = index === 0;
      const tag = isHeader ? 'th' : 'td';
      const className = isHeader ? 'ai-table-header' : 'ai-table-cell';
      
      tableHtml += `<tr class="ai-table-row">`;
      row.forEach(cell => {
        tableHtml += `<${tag} class="${className}">${cell}</${tag}>`;
      });
      tableHtml += '</tr>';
    });
    
    tableHtml += '</table></div>';
    
    return this.sanitizer.bypassSecurityTrustHtml(tableHtml);
  }

  /**
   * Parse list responses
   */
  parseListResponse(text: string): SafeHtml {
    const listItems = text.split('\n').filter(line => 
      line.trim().startsWith('•') || 
      line.trim().startsWith('-') || 
      line.trim().startsWith('*') ||
      /^\d+\./.test(line.trim())
    );

    if (listItems.length === 0) {
      return this.sanitizer.bypassSecurityTrustHtml(text);
    }

    let listHtml = '<ul class="ai-list ai-list-enhanced">';
    listItems.forEach(item => {
      const cleanItem = item.replace(/^[•\-\*]\s*/, '').replace(/^\d+\.\s*/, '');
      listHtml += `<li class="ai-list-item ai-list-item-enhanced">${cleanItem}</li>`;
    });
    listHtml += '</ul>';

    return this.sanitizer.bypassSecurityTrustHtml(listHtml);
  }
}
