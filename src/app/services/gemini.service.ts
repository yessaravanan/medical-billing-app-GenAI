import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { ResponseFormatterService } from './response-formatter.service';

export interface GeminiResponse {
  text: string;
  suggestions?: string[];
  confidence?: number;
  dataSources?: string[];
}

export interface SystemData {
  bills: any[];
  payments: any[];
  customers: any[];
  vendors: any[];
  exceptions?: any[]; // Add exceptions data
  yearlyStats?: any; // Add yearly breakdown
  varianceData?: any; // Add variance-specific data
  summary: {
    totalBills: number;
    totalPayments: number;
    totalCustomers: number;
    totalVendors: number;
    outstandingBalance: number;
    totalRevenue: number;
    totalCollected: number;
    totalExceptions?: number; // Add exception count
  };
}

@Injectable({
  providedIn: 'root'
})
export class GeminiService {
  private readonly API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
  private readonly API_KEY = environment.geminiApiKey || 'your-api-key-here';

  constructor(private http: HttpClient, private formatter: ResponseFormatterService) {}

  async generateResponse(userInput: string, systemData: SystemData): Promise<GeminiResponse> {
    const maxRetries = 3;
    let lastError: any;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const prompt = this.buildPrompt(userInput, systemData);
        console.log('Gemini API URL:', `${this.API_URL}?key=${this.API_KEY.substring(0, 10)}...`);
        console.log('Gemini API Key (first 10 chars):', this.API_KEY.substring(0, 10));
        
        const response = await this.http.post(`${this.API_URL}?key=${this.API_KEY}`, {
          contents: [{
            parts: [{
              text: prompt
            }]
          }],
          generationConfig: {
            temperature: 0.7,
            topK: 40,
            topP: 0.95,
            maxOutputTokens: 4000,
          },
          safetySettings: [
            {
              category: "HARM_CATEGORY_HARASSMENT",
              threshold: "BLOCK_MEDIUM_AND_ABOVE"
            },
            {
              category: "HARM_CATEGORY_HATE_SPEECH",
              threshold: "BLOCK_MEDIUM_AND_ABOVE"
            },
            {
              category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
              threshold: "BLOCK_MEDIUM_AND_ABOVE"
            },
            {
              category: "HARM_CATEGORY_DANGEROUS_CONTENT",
              threshold: "BLOCK_MEDIUM_AND_ABOVE"
            }
          ]
        }).toPromise();

        return this.parseGeminiResponse(response);
      } catch (error: any) {
        lastError = error;
        
        // Check if it's a rate limit error
        if (error.status === 429) {
          const delay = Math.pow(2, attempt) * 1000; // Exponential backoff: 2s, 4s, 8s
          console.log(`Rate limit hit, waiting ${delay}ms before retry ${attempt}/${maxRetries}`);
          await new Promise(resolve => setTimeout(resolve, delay));
          continue;
        }
        
        // For other errors, don't retry
        console.error('Gemini API Error:', error);
        throw new Error('Failed to generate AI response');
      }
    }
    
    // If all retries failed
    console.error('Gemini API Error after all retries:', lastError);
    throw new Error('Failed to generate AI response after retries');
  }

  private buildPrompt(userInput: string, systemData: SystemData): string {
    console.log('🔍 DEBUG: SystemData received:', JSON.stringify(systemData, null, 2));
    console.log('🔍 DEBUG: Yearly stats:', systemData.yearlyStats);
    console.log('🔍 DEBUG: Years available:', systemData.yearlyStats ? Object.keys(systemData.yearlyStats) : 'No yearly stats');
    
    const dataSummary = `
**System Overview:**
- Total Bills: ${systemData.summary.totalBills}
- Total Payments: ${systemData.summary.totalPayments}
- Total Customers: ${systemData.summary.totalCustomers}
- Total Vendors: ${systemData.summary.totalVendors}
- Outstanding Balance: $${systemData.summary.outstandingBalance.toFixed(2)}
- Total Revenue: $${systemData.summary.totalRevenue.toFixed(2)}
- Total Collected: $${systemData.summary.totalCollected.toFixed(2)}

**Yearly Breakdown:**
${systemData.yearlyStats ? Object.keys(systemData.yearlyStats).map(year => {
  const yearData = systemData.yearlyStats[year];
  return `**${year}:**
- Bills: ${yearData.bills} (Revenue: $${yearData.totalRevenue.toFixed(2)})
- Payments: ${yearData.payments} (Collected: $${yearData.totalCollected.toFixed(2)})
- Outstanding: $${yearData.outstandingBalance.toFixed(2)}`;
}).join('\n\n') : 'No yearly data available'}

**Work Queue (Pending & Overdue Bills):**
${systemData.bills.filter(bill => bill.status === 'PENDING' || bill.status === 'OVERDUE').slice(0, 10).map(bill => 
  `- Bill #${bill.billNumber}: $${bill.totalAmount.toFixed(2)} (${bill.status}) - Customer: ${bill.customerName} - Due: ${new Date(bill.dueDate).toLocaleDateString()}`
).join('\n')}
- Total Work Queue Items: ${systemData.bills.filter(bill => bill.status === 'PENDING' || bill.status === 'OVERDUE').length}

**Recent Bills (last 10):**
${systemData.bills.slice(0, 10).map(bill => 
  `- Bill #${bill.billNumber}: $${bill.totalAmount.toFixed(2)} (${bill.status}) - Customer: ${bill.customerName} - Date: ${new Date(bill.createdAt).toLocaleDateString()}`
).join('\n')}

**Recent Payments (last 10):**
${systemData.payments.slice(0, 10).map(payment => {
  // Find vendor name from bills data
  const bill = systemData.bills.find(b => b.id === payment.billId);
  const vendorName = bill ? bill.vendorName : 'Unknown Vendor';
  return `- Payment #${payment.paymentNumber}: $${payment.amount.toFixed(2)} (${payment.method}) - Vendor: ${vendorName} - Status: ${payment.status} - Date: ${payment.paymentDate ? new Date(payment.paymentDate).toLocaleDateString() : new Date(payment.createdAt).toLocaleDateString()}`;
}).join('\n')}

**Recent Customers (last 3):**
${systemData.customers.slice(0, 3).map(customer => 
  `- ${customer.firstName} ${customer.lastName} (${customer.email}) - Created: ${new Date(customer.createdAt).toLocaleDateString()}`
).join('\n')}

**Recent Vendors (last 3):**
${systemData.vendors.slice(0, 3).map(vendor => 
  `- ${vendor.name} (${vendor.email}) - Status: ${vendor.status}`
).join('\n')}

**Variance Summary:**
${systemData.exceptions ? `
- Total Variances: ${systemData.exceptions.length}
- Open Variances: ${systemData.exceptions.filter((variance: any) => variance.status === 'OPEN').length}
- Critical Variances: ${systemData.exceptions.filter((variance: any) => variance.severity === 'CRITICAL').length}

**Variance Breakdown by Category:**
${this.getVarianceCategorySummary(systemData.exceptions)}

**Recent Variances (last 5):**
${systemData.exceptions.slice(0, 5).map((variance: any) => 
  `- ${variance.exceptionNumber}: ${variance.category} (${variance.severity}) - ${variance.vendorName} - ${variance.errorMessage}`
).join('\n')}
` : 'No variance data available'}`;

    return `You are an AI assistant for a Medical Billing System. You help users with:

• 📊 **Analytics & Insights** - Revenue trends, payment patterns, customer behavior
• 💰 **Financial Management** - Outstanding balances, variance management, payouts
• 🏥 **Operations** - Vendor performance, bill status, reports
• 🔍 **Data Queries** - Custom searches, trend analysis, metrics

**Guidelines:**
- Always provide specific, data-driven responses based on the system data provided
- Use emojis and formatting to make responses clear and engaging
- Be helpful and professional in your responses
- When you don't have specific data, say so clearly
- Provide actionable insights and recommendations
- Use markdown formatting for better readability
- Include relevant statistics and percentages when possible

**Work Queue Definition (CRITICAL):**
- Work queue contains ONLY pending and overdue bills
- Work queue does NOT include exceptions or variances
- When user asks about "work queue", respond ONLY with pending/overdue bills
- Only mention exceptions if user explicitly asks about exceptions separately
- Example work queue items: Bills with status PENDING or OVERDUE

**Variance Resolution Recommendations (IMPORTANT):**
When discussing variances, always include recommended resolution actions based on category:

1. **BILL_DATE_ISSUE:**
   - Review bill date accuracy with vendor
   - Verify billing timeline compliance
   - Escalate if date exceeds policy limits
   - Update bill date if error confirmed

2. **CUSTOMER_DATA_ISSUE:**
   - Verify customer information against master records
   - Request updated customer data from source
   - Sync with customer database
   - Flag for manual review if mismatch persists

3. **REQUIREMENT_DATA_ISSUE:**
   - Validate requirements against policy
   - Check authorization status
   - Update requirement data from authoritative source
   - Contact provider for missing requirements

4. **AMOUNT_DATA_ISSUE:**
   - Review payment history for duplicates
   - Verify against negotiated rates contract
   - Initiate refund process if overpayment confirmed
   - Update payment records with correct amount

5. **FILE_ISSUE:**
   - Reprocess file with corrected format
   - Validate file structure against specification
   - Contact vendor for corrected file submission
   - Review file validation rules

**Table Formatting (CRITICAL - NO LINE BREAKS):**
- Generate tables using HTML format, NOT markdown
- Use this EXACT HTML structure for tables (NO line breaks):
  <div class="html-table-wrapper"><h3>Table Title</h3><table><thead><tr><th>Header1</th><th>Header2</th></tr></thead><tbody><tr><td>Value1</td><td>Value2</td></tr></tbody></table></div>
- NEVER add <br> tags before <div class="html-table-wrapper">
- NEVER add <br> tags after <h3> tags
- NEVER add <br> tags before <table> tags
- Place HTML table immediately after introductory text with NO spacing
- Keep tables COMPACT and mobile-friendly
- Limit to maximum 4-5 columns per table
- Use short, descriptive headers (max 15 characters)
- Keep cell content concise (max 25 characters)
- Split large datasets into multiple smaller tables
- Use abbreviations for common terms (e.g., "Amt" for Amount, "Stat" for Status)
- Prioritize most important data in first columns

**Response Format:**
- Start with a clear title using emojis
- Use bullet points for lists
- Include relevant data and statistics
- End with actionable suggestions
- Keep responses concise but comprehensive

User Question: "${userInput}"

${dataSummary}

Please provide a comprehensive, data-driven response to the user's question. Use the system data to give specific insights and recommendations.`;

    const fullPrompt = `You are an AI assistant for a Medical Billing System. You help users with:

• 📊 **Analytics & Insights** - Revenue trends, payment patterns, customer behavior
• 💰 **Financial Management** - Outstanding balances, variance management, payouts
• 🏥 **Operations** - Vendor performance, bill status, reports
• 🔍 **Data Queries** - Custom searches, trend analysis, metrics

**Guidelines:**
- Always provide specific, data-driven responses based on the system data provided
- Use emojis and formatting to make responses clear and engaging
- Be helpful and professional in your responses
- When you don't have specific data, say so clearly
- Provide actionable insights and recommendations
- Use markdown formatting for better readability
- Include relevant statistics and percentages when possible

**Vendor-by-Year Analysis (CRITICAL):**
- For "vendor by year" queries, you CAN and MUST provide vendor-specific payment analysis
- Use the payment data with vendorId to link payments to vendors via bills
- Create tables showing payments by vendor for each year
- Format: Vendor Name | Year | Total Payments | Payment Count | Average Payment
- Group payments by vendor and year using the payment data provided
- Use HTML tables for vendor-by-year breakdowns

**Table Formatting (IMPORTANT):**
- Keep tables COMPACT and mobile-friendly
- Limit to maximum 4-5 columns per table
- Use short, descriptive headers (max 15 characters)
- Keep cell content concise (max 25 characters)
- Split large datasets into multiple smaller tables
- Use abbreviations for common terms (e.g., "Amt" for Amount, "Stat" for Status)
- Prioritize most important data in first columns

**Response Format:**
- Start with a clear title using emojis
- Use bullet points for lists
- Include relevant data and statistics
- End with actionable suggestions
- Keep responses concise but comprehensive

User Question: "${userInput}"

${dataSummary}

**Sample Bills (representative from all years):**
${systemData.bills.slice(0, 12).map(bill => 
  `- Bill #${bill.billNumber}: $${bill.totalAmount.toFixed(2)} (${bill.status}) - Customer: ${bill.customerName} - Date: ${new Date(bill.createdAt).toLocaleDateString()}`
).join('\n')}

**Sample Payments (representative from all years):**
${systemData.payments.slice(0, 12).map(payment => {
  // Find vendor name from bills data
  const bill = systemData.bills.find(b => b.id === payment.billId);
  const vendorName = bill ? bill.vendorName : 'Unknown Vendor';
  return `- Payment #${payment.paymentNumber}: $${payment.amount.toFixed(2)} (${payment.method}) - Vendor: ${vendorName} - Status: ${payment.status} - Date: ${payment.paymentDate ? new Date(payment.paymentDate).toLocaleDateString() : new Date(payment.createdAt).toLocaleDateString()}`;
}).join('\n')}

**Recent Customers (last 3):**
${systemData.customers.slice(0, 3).map(customer => 
  `- ${customer.firstName} ${customer.lastName} (${customer.email}) - Created: ${new Date(customer.createdAt).toLocaleDateString()}`
).join('\n')}

**Recent Vendors (last 3):**
${systemData.vendors.slice(0, 3).map(vendor => 
  `- ${vendor.name} (${vendor.email}) - Status: ${vendor.status}`
).join('\n')}

Please provide a comprehensive, data-driven response to the user's question. Use the system data to give specific insights and recommendations.`;

    console.log('🔍 DEBUG: Full prompt being sent to Gemini:');
    console.log('==========================================');
    console.log(fullPrompt);
    console.log('==========================================');
    
    return fullPrompt;
  }

  private parseGeminiResponse(response: any): GeminiResponse {
    console.log('Gemini API Response:', JSON.stringify(response, null, 2));
    
    // Check if response has the expected structure
    if (!response || !response.candidates || !Array.isArray(response.candidates) || response.candidates.length === 0) {
      console.error('Gemini API: Invalid response structure - no candidates found');
      throw new Error('Invalid Gemini API response structure');
    }
    
    const candidate = response.candidates[0];
    
    // Check for MAX_TOKENS finish reason
    if (candidate.finishReason === 'MAX_TOKENS') {
      console.warn('Gemini API: Response truncated due to token limit');
      // Try to extract partial content if available
      if (candidate.content && candidate.content.parts && candidate.content.parts.length > 0) {
        const content = candidate.content.parts[0].text;
        if (content && content.trim()) {
          // Apply formatting to truncated response
          const formattedResponse = this.formatter.autoFormatStatistics(content);
          
          return {
            text: `🟢 Gemini AI\n\n${formattedResponse.text}\n\n*[Response truncated due to token limit]*`,
            suggestions: ['Payment trends', 'Customer insights', 'Generate report', 'Financial analysis'],
            confidence: 0.8,
            dataSources: ['Google Gemini 2.5 Flash', 'System Data']
          };
        }
      }
      throw new Error('Response truncated due to token limit');
    }
    
    if (!candidate || !candidate.content || !candidate.content.parts || !Array.isArray(candidate.content.parts) || candidate.content.parts.length === 0) {
      console.error('Gemini API: Invalid candidate structure - no content parts found');
      throw new Error('Invalid Gemini API candidate structure');
    }
    
    const content = candidate.content.parts[0].text;
    if (!content || content.trim() === '') {
      console.error('Gemini API: Empty content received');
      throw new Error('Empty content from Gemini API');
    }
    
    // Apply formatting to the response
    const formattedResponse = this.formatter.autoFormatStatistics(content);
    
    // Clean up excessive line breaks in HTML tables
    let cleanedText = formattedResponse.text && formattedResponse.text.trim() !== '' 
      ? formattedResponse.text 
      : content;
    
    // Remove excessive <br> tags before HTML tables
    cleanedText = this.cleanHtmlTableSpacing(cleanedText);
    
    return {
      text: `🟢 Gemini AI\n\n${cleanedText}`,
      suggestions: ['Payment trends', 'Customer insights', 'Generate report', 'Financial analysis'],
      confidence: 0.9,
      dataSources: ['Google Gemini 2.5 Flash', 'System Data']
    };
  }

  // Test method to verify API connection
  async testConnection(): Promise<boolean> {
    try {
      const response = await this.generateResponse('Hello, can you help me?', {
        bills: [],
        payments: [],
        customers: [],
        vendors: [],
        summary: {
          totalBills: 0,
          totalPayments: 0,
          totalCustomers: 0,
          totalVendors: 0,
          outstandingBalance: 0,
          totalRevenue: 0,
          totalCollected: 0
        }
      });
      return response.text.length > 0;
    } catch (error) {
      console.error('Gemini connection test failed:', error);
      return false;
    }
  }

  /**
   * Clean up excessive line breaks in HTML tables
   */
  private cleanHtmlTableSpacing(text: string): string {
    if (!text || !text.includes('<div class="html-table-wrapper">')) {
      return text;
    }
    
    console.log('🧹 [BR CLEANUP] Original text length:', text.length);
    console.log('🧹 [BR CLEANUP] BR tag count:', (text.match(/<br\s*\/?>/gi) || []).length);
    
    // Remove excessive <br> tags before HTML table wrappers
    let cleaned = text.replace(/(<br\s*\/?>){3,}/gi, '<br><br>');
    
    // Remove multiple consecutive <br> tags before <div class="html-table-wrapper">
    cleaned = cleaned.replace(/(<br\s*\/?>)+<div class="html-table-wrapper">/gi, '<div class="html-table-wrapper">');
    
    // Remove <br> tags immediately before <div class="html-table-wrapper">
    cleaned = cleaned.replace(/<br\s*\/?>\s*<div class="html-table-wrapper">/gi, '<div class="html-table-wrapper">');
    
    // Remove excessive <br> tags after </div> closing tags
    cleaned = cleaned.replace(/<\/div>(<br\s*\/?>){3,}/gi, '</div><br>');
    
    // Additional cleanup: Remove any <br> tags that appear right after opening div
    cleaned = cleaned.replace(/<div class="html-table-wrapper">(<br\s*\/?>)+/gi, '<div class="html-table-wrapper">');
    
    // Remove <br> tags that appear right after h3 tags
    cleaned = cleaned.replace(/<h3>([^<]*)<\/h3>(<br\s*\/?>)+/gi, '<h3>$1</h3>');
    
    // Remove <br> tags that appear right before table tags
    cleaned = cleaned.replace(/(<br\s*\/?>)+<table>/gi, '<table>');
    
    console.log('🧹 [BR CLEANUP] Cleaned text length:', cleaned.length);
    console.log('🧹 [BR CLEANUP] BR tag count after cleanup:', (cleaned.match(/<br\s*\/?>/gi) || []).length);
    
    return cleaned;
  }

  /**
   * Get variance category summary for Gemini prompt
   */
  private getVarianceCategorySummary(variances: any[]): string {
    const categoryMap = new Map<string, number>();
    
    variances.forEach((variance: any) => {
      const category = variance.category;
      categoryMap.set(category, (categoryMap.get(category) || 0) + 1);
    });
    
    return Array.from(categoryMap.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([category, count]) => `- ${category}: ${count} variances`)
      .join('\n');
  }
}
