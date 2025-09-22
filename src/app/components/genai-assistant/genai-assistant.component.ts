import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BillService } from '../../services/bill.service';
import { PaymentService } from '../../services/payment.service';
import { CustomerService } from '../../services/customer.service';
import { VendorService } from '../../services/vendor.service';

interface ChatMessage {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
  suggestions?: string[];
}


@Component({
  selector: 'app-genai-assistant',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule
  ],
  templateUrl: './genai-assistant.component.html',
  styleUrls: ['./genai-assistant.component.scss']
})
export class GenaiAssistantComponent implements OnInit {
  isExpanded = false;
  userInput = '';
  messages: ChatMessage[] = [];
  isLoading = false;
  currentTime = new Date();

  constructor(
    private billService: BillService,
    private paymentService: PaymentService,
    private customerService: CustomerService,
    private vendorService: VendorService
  ) {}


  commonQueries = [
    'Show me the pending variance work queue',
    'How many bills are pending?',
    'How many active vendors?',
    'What is the total payout this month?',
    'Which vendors have overdue payments?',
    'Show me payment trends',
    'Generate a billing report',
    'Find customers with outstanding balances'
  ];

  ngOnInit() {
    this.addWelcomeMessage();
  }

  toggleExpanded() {
    this.isExpanded = !this.isExpanded;
    if (this.isExpanded && this.messages.length === 1) {
      this.addWelcomeMessage();
    }
  }

  addWelcomeMessage() {
    const welcomeMessage: ChatMessage = {
      id: 'welcome',
      text: 'Hello! I\'m your AI assistant for the Medical Billing System. I can help you with billing queries, payment analysis, report generation, and more. How can I assist you today?',
      isUser: false,
      timestamp: new Date(),
      suggestions: [
        'Check pending bills',
        'Show payment summary',
        'Generate report',
        'Find overdue payments'
      ]
    };
    this.messages = [welcomeMessage];
  }

  sendMessage() {
    if (!this.userInput.trim()) return;
    this.sendMessageFromInput(this.userInput);
    this.userInput = '';
  }

  sendMessageFromInput(inputValue: string) {
    if (!inputValue.trim()) return;

    console.log('AI Assistant: User input received:', inputValue);

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      text: inputValue,
      isUser: true,
      timestamp: new Date()
    };

    this.messages.push(userMessage);
    this.isLoading = true;
    this.currentTime = new Date();

    // Simulate AI response
    setTimeout(() => {
      console.log('AI Assistant: Generating response for:', inputValue);
      const aiResponse = this.generateAIResponse(inputValue);
      console.log('AI Assistant: Generated response:', aiResponse);
      
      const aiMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        text: aiResponse.text,
        isUser: false,
        timestamp: new Date(),
        suggestions: aiResponse.suggestions
      };
      this.messages.push(aiMessage);
      this.isLoading = false;
    }, 1500);
  }


  sendSuggestion(suggestion: string) {
    this.sendMessageFromInput(suggestion);
  }

  private generateAIResponse(input: string): { text: string; suggestions?: string[] } {
    const lowerInput = input.toLowerCase();
    console.log('AI Assistant: Processing input:', input, 'Lowercase:', lowerInput);

    if (lowerInput.includes('pending') && (lowerInput.includes('variance') || lowerInput.includes('work') || lowerInput.includes('queue'))) {
      console.log('AI Assistant: Matched pending variance work queue query');
      const bills = this.billService.getAllBillsSync();
      const pendingBills = bills.filter(bill => 
        bill.balanceAmount > 0 && 
        bill.status !== 'PAID' && 
        bill.status !== 'CANCELLED' &&
        bill.billDate.getFullYear() === 2025
      );
      
      const totalPending = pendingBills.reduce((sum, bill) => sum + bill.balanceAmount, 0);
      
      let responseText = `📋 **Pending Variance Work Queue Status:**\n\n`;
      responseText += `You have ${pendingBills.length} pending bills requiring attention, totaling $${totalPending.toFixed(2)}.\n\n`;
      
      if (pendingBills.length > 0) {
        responseText += '**Current Pending Bills:**\n';
        pendingBills.forEach((bill, index) => {
          responseText += `${index + 1}. Bill #${bill.billNumber}\n`;
          responseText += `   • Customer: ${bill.customerName}\n`;
          responseText += `   • Vendor: ${bill.vendorName}\n`;
          responseText += `   • Amount: $${bill.balanceAmount.toFixed(2)}\n`;
          responseText += `   • Due Date: ${bill.dueDate.toLocaleDateString()}\n`;
          responseText += `   • Status: ${bill.status}\n\n`;
        });
        responseText += '💡 **Recommendation:** Review these bills and take appropriate action (approve, deny, or request more information).';
      } else {
        responseText += '✅ **Great news!** All bills are up to date and there are no pending variances in the work queue.';
      }
      
      return {
        text: responseText,
        suggestions: ['Show bill details', 'Approve all pending', 'Generate variance report', 'Check payment status']
      };
    }

    if (lowerInput.includes('bill') && lowerInput.includes('status')) {
      console.log('AI Assistant: Matched bill status query');
      const bills = this.billService.getAllBillsSync();
      const pendingBills = bills.filter(bill => 
        bill.balanceAmount > 0 && 
        bill.status !== 'PAID' && 
        bill.status !== 'CANCELLED' &&
        bill.billDate.getFullYear() === 2025
      );
      
      const totalPending = pendingBills.reduce((sum, bill) => sum + bill.balanceAmount, 0);
      
      let responseText = `Based on your current data, you have ${pendingBills.length} pending bills totaling $${totalPending.toFixed(2)}.\n\n`;
      
      if (pendingBills.length > 0) {
        responseText += 'Here\'s the breakdown:\n\n';
        pendingBills.forEach(bill => {
          responseText += `• Bill #${bill.billNumber}: $${bill.balanceAmount.toFixed(2)} (Due: ${bill.dueDate.toLocaleDateString()})\n`;
        });
        responseText += '\nWould you like me to show more details about any specific bill?';
      } else {
        responseText += 'All bills are up to date!';
      }
      
      return {
        text: responseText,
        suggestions: ['Show bill details', 'Check payment history', 'Generate bill report']
      };
    }

    if (lowerInput.includes('check') && lowerInput.includes('payment') && lowerInput.includes('trend')) {
      console.log('AI Assistant: Matched check payment trends query');
      const payments = this.paymentService.getAllPaymentsSync();
      const currentYearPayments = payments.filter(payment => payment.paymentDate.getFullYear() === 2025);
      
      // Group payments by month
      const monthlyData = currentYearPayments.reduce((acc, payment) => {
        const month = payment.paymentDate.toLocaleDateString('en-US', { month: 'long' });
        if (!acc[month]) {
          acc[month] = { total: 0, completed: 0, pending: 0, count: 0 };
        }
        acc[month].total += payment.amount;
        acc[month].count += 1;
        if (payment.status === 'COMPLETED') {
          acc[month].completed += payment.amount;
        } else {
          acc[month].pending += payment.amount;
        }
        return acc;
      }, {} as { [key: string]: { total: number; completed: number; pending: number; count: number } });
      
      let responseText = `📈 **Payment Trends Analysis (2025):**\n\n`;
      
      if (Object.keys(monthlyData).length > 0) {
        responseText += `**Monthly Breakdown:**\n`;
        Object.entries(monthlyData).forEach(([month, data]) => {
          const completionRate = data.total > 0 ? (data.completed / data.total * 100) : 0;
          responseText += `• ${month}: $${data.total.toFixed(2)} (${data.count} payments, ${completionRate.toFixed(1)}% completed)\n`;
        });
        responseText += '\n';
      }
      
      // Overall trends
      const totalAmount = currentYearPayments.reduce((sum, p) => sum + p.amount, 0);
      const completedAmount = currentYearPayments.filter(p => p.status === 'COMPLETED').reduce((sum, p) => sum + p.amount, 0);
      const overallCompletionRate = totalAmount > 0 ? (completedAmount / totalAmount * 100) : 0;
      
      responseText += `**Overall Trends:**\n`;
      responseText += `• Total Payments: ${currentYearPayments.length}\n`;
      responseText += `• Total Amount: $${totalAmount.toFixed(2)}\n`;
      responseText += `• Completion Rate: ${overallCompletionRate.toFixed(1)}%\n`;
      responseText += `• Average Payment: $${currentYearPayments.length > 0 ? (totalAmount / currentYearPayments.length).toFixed(2) : '0.00'}\n\n`;
      
      responseText += `💡 **Insights:** ${overallCompletionRate > 50 ? 'Good payment completion rate!' : 'Consider following up on pending payments.'}`;
      
      return {
        text: responseText,
        suggestions: ['Payment summary', 'Show payment details', 'Export trends report', 'Payment analysis']
      };
    }

    if (lowerInput.includes('payment') && (lowerInput.includes('summary') || lowerInput.includes('trend'))) {
      console.log('AI Assistant: Matched payment summary/trends query');
      const payments = this.paymentService.getAllPaymentsSync();
      const currentYearPayments = payments.filter(payment => payment.paymentDate.getFullYear() === 2025);
      
      const totalPayments = currentYearPayments.length;
      const totalAmount = currentYearPayments.reduce((sum, payment) => sum + payment.amount, 0);
      const completedPayments = currentYearPayments.filter(p => p.status === 'COMPLETED');
      const pendingPayments = currentYearPayments.filter(p => p.status === 'PENDING');
      
      const completedAmount = completedPayments.reduce((sum, payment) => sum + payment.amount, 0);
      const pendingAmount = pendingPayments.reduce((sum, payment) => sum + payment.amount, 0);
      
      // Group by payment method
      const paymentMethods = currentYearPayments.reduce((acc, payment) => {
        acc[payment.method] = (acc[payment.method] || 0) + payment.amount;
        return acc;
      }, {} as { [key: string]: number });
      
      let responseText = `Here's your payment summary for 2025:\n\n📊 **Payment Overview:**\n`;
      responseText += `• Total Payments: ${totalPayments}\n`;
      responseText += `• Total Amount: $${totalAmount.toFixed(2)}\n`;
      responseText += `• Completed: $${completedAmount.toFixed(2)}\n`;
      responseText += `• Pending: $${pendingAmount.toFixed(2)}\n\n`;
      
      if (Object.keys(paymentMethods).length > 0) {
        responseText += `💰 **Payment Methods:**\n`;
        Object.entries(paymentMethods).forEach(([method, amount]) => {
          responseText += `• ${method}: $${amount.toFixed(2)}\n`;
        });
        responseText += '\n';
      }
      
      // Calculate trend (simplified)
      const completionRate = totalPayments > 0 ? (completedPayments.length / totalPayments * 100) : 0;
      responseText += `📈 **Trend:** Payment completion rate is ${completionRate.toFixed(1)}%`;
      
      return {
        text: responseText,
        suggestions: ['Show payment details', 'Export payment report', 'Check payment trends', 'Payment analysis']
      };
    }

    if (lowerInput.includes('vendor') && (lowerInput.includes('active') || lowerInput.includes('how many') || lowerInput.includes('count'))) {
      console.log('AI Assistant: Matched vendor count/active query');
      const vendors = this.vendorService.getAllVendorsSync();
      const activeVendors = vendors.filter(vendor => vendor.isActive !== false); // Assuming isActive exists or default to true
      
      let responseText = `**Vendor Information:**\n\n`;
      responseText += `📊 **Vendor Count:**\n`;
      responseText += `• Total Vendors: ${vendors.length}\n`;
      responseText += `• Active Vendors: ${activeVendors.length}\n\n`;
      
      if (activeVendors.length > 0) {
        responseText += `**Active Vendors:**\n`;
        activeVendors.forEach((vendor, index) => {
          responseText += `${index + 1}. ${vendor.name}\n`;
          responseText += `   • Contact Person: ${vendor.contactPerson}\n`;
          responseText += `   • Location: ${vendor.address.city}, ${vendor.address.state}\n`;
          responseText += `   • Email: ${vendor.email}\n`;
          responseText += `   • Phone: ${vendor.phone}\n\n`;
        });
      }
      
      return {
        text: responseText,
        suggestions: ['Vendor analysis', 'Show vendor details', 'Generate vendor report', 'Vendor performance']
      };
    }

    if (lowerInput.includes('vendor') && !lowerInput.includes('analysis') && !lowerInput.includes('active') && !lowerInput.includes('how many') && !lowerInput.includes('count')) {
      console.log('AI Assistant: Matched general vendor query');
      const vendors = this.vendorService.getAllVendorsSync();
      const bills = this.billService.getAllBillsSync();
      
      const currentYearBills = bills.filter(bill => bill.billDate.getFullYear() === 2025);
      
      let responseText = `**Vendor Overview:**\n\n`;
      responseText += `📊 **Summary:**\n`;
      responseText += `• Total Vendors: ${vendors.length}\n`;
      responseText += `• Vendors with Bills (2025): ${new Set(currentYearBills.map(b => b.vendorId)).size}\n\n`;
      
      if (vendors.length > 0) {
        responseText += `**All Vendors:**\n`;
        vendors.forEach((vendor, index) => {
          const vendorBills = currentYearBills.filter(bill => bill.vendorId === vendor.id);
          const totalBillAmount = vendorBills.reduce((sum, bill) => sum + bill.totalAmount, 0);
          
          responseText += `${index + 1}. ${vendor.name}\n`;
          responseText += `   • Contact: ${vendor.contactPerson}\n`;
          responseText += `   • Bills (2025): ${vendorBills.length}\n`;
          responseText += `   • Total Amount: $${totalBillAmount.toFixed(2)}\n`;
          responseText += `   • Email: ${vendor.email}\n\n`;
        });
      }
      
      return {
        text: responseText,
        suggestions: ['How many active vendors?', 'Vendor analysis', 'Show vendor details', 'Generate vendor report']
      };
    }

    if (lowerInput.includes('vendor') && lowerInput.includes('analysis')) {
      console.log('AI Assistant: Matched vendor analysis query');
      const vendors = this.vendorService.getAllVendorsSync();
      const bills = this.billService.getAllBillsSync();
      const payments = this.paymentService.getAllPaymentsSync();
      
      let responseText = `**Vendor Performance Analysis:**\n\n`;
      
      vendors.forEach(vendor => {
        const vendorBills = bills.filter(bill => bill.vendorId === vendor.id && bill.billDate.getFullYear() === 2025);
        const vendorPayments = payments.filter(payment => payment.vendorId === vendor.id && payment.paymentDate.getFullYear() === 2025);
        
        const totalBills = vendorBills.length;
        const totalBillAmount = vendorBills.reduce((sum, bill) => sum + bill.totalAmount, 0);
        const pendingAmount = vendorBills.reduce((sum, bill) => sum + bill.balanceAmount, 0);
        const paidAmount = totalBillAmount - pendingAmount;
        
        const totalPayments = vendorPayments.length;
        const totalPaymentAmount = vendorPayments.reduce((sum, payment) => sum + payment.amount, 0);
        
        responseText += `🏥 **${vendor.name}:**\n`;
        responseText += `• Total Bills: ${totalBills} ($${totalBillAmount.toFixed(2)})\n`;
        responseText += `• Paid Amount: $${paidAmount.toFixed(2)}\n`;
        responseText += `• Pending Amount: $${pendingAmount.toFixed(2)}\n`;
        responseText += `• Total Payments: ${totalPayments} ($${totalPaymentAmount.toFixed(2)})\n`;
        
        if (totalBills > 0) {
          const paymentRate = (paidAmount / totalBillAmount * 100);
          responseText += `• Payment Rate: ${paymentRate.toFixed(1)}%\n`;
        }
        responseText += '\n';
      });
      
      responseText += `**Recommendation:** ${bills.filter(b => b.balanceAmount > 0).length > 0 ? 'Consider following up with vendors for faster payment processing.' : 'All vendor payments are up to date!'}`;
      
      return {
        text: responseText,
        suggestions: ['Contact vendors', 'Set payment reminders', 'Generate vendor report', 'Vendor performance']
      };
    }

    if (lowerInput.includes('payout') && (lowerInput.includes('month') || lowerInput.includes('total'))) {
      console.log('AI Assistant: Matched revenue query');
      const bills = this.billService.getAllBillsSync();
      const payments = this.paymentService.getAllPaymentsSync();
      
      const currentYearBills = bills.filter(bill => bill.billDate.getFullYear() === 2025);
      const currentYearPayments = payments.filter(payment => payment.paymentDate.getFullYear() === 2025);
      
      const totalBillAmount = currentYearBills.reduce((sum, bill) => sum + bill.totalAmount, 0);
      const totalPaidAmount = currentYearBills.reduce((sum, bill) => sum + bill.paidAmount, 0);
      const totalPaymentAmount = currentYearPayments.reduce((sum, payment) => sum + payment.amount, 0);
      
      let responseText = `💰 **Payout Summary (2025):**\n\n`;
      responseText += `📊 **Total Payout:**\n`;
      responseText += `• Total Bills Generated: $${totalBillAmount.toFixed(2)}\n`;
      responseText += `• Total Amount Paid: $${totalPaidAmount.toFixed(2)}\n`;
      responseText += `• Total Payments Processed: $${totalPaymentAmount.toFixed(2)}\n`;
      responseText += `• Outstanding Balance: $${(totalBillAmount - totalPaidAmount).toFixed(2)}\n\n`;
      
      const currentMonth = new Date().getMonth();
      const currentMonthBills = currentYearBills.filter(bill => bill.billDate.getMonth() === currentMonth);
      const currentMonthPayments = currentYearPayments.filter(payment => payment.paymentDate.getMonth() === currentMonth);
      
      const monthBillAmount = currentMonthBills.reduce((sum, bill) => sum + bill.totalAmount, 0);
      const monthPaidAmount = currentMonthPayments.reduce((sum, payment) => sum + payment.amount, 0);
      
      responseText += `📅 **This Month (${new Date().toLocaleDateString('en-US', { month: 'long' })}):**\n`;
      responseText += `• Bills Generated: $${monthBillAmount.toFixed(2)}\n`;
      responseText += `• Payments Received: $${monthPaidAmount.toFixed(2)}\n`;
      
      return {
        text: responseText
      };
    }

    if (lowerInput.includes('overdue') && lowerInput.includes('vendor')) {
      console.log('AI Assistant: Matched vendor overdue query');
      const bills = this.billService.getAllBillsSync();
      const vendors = this.vendorService.getAllVendorsSync();
      
      const currentDate = new Date();
      const overdueBills = bills.filter(bill => 
        bill.dueDate < currentDate && 
        bill.balanceAmount > 0 && 
        bill.status !== 'PAID' &&
        bill.billDate.getFullYear() === 2025
      );
      
      let responseText = `⚠️ **Vendors with Overdue Payments:**\n\n`;
      
      if (overdueBills.length > 0) {
        const vendorOverdue = overdueBills.reduce((acc, bill) => {
          if (!acc[bill.vendorId]) {
            acc[bill.vendorId] = { name: bill.vendorName, bills: [], total: 0 };
          }
          acc[bill.vendorId].bills.push(bill);
          acc[bill.vendorId].total += bill.balanceAmount;
          return acc;
        }, {} as { [key: string]: { name: string; bills: any[]; total: number } });
        
        Object.values(vendorOverdue).forEach((vendor, index) => {
          responseText += `${index + 1}. **${vendor.name}**\n`;
          responseText += `   • Overdue Amount: $${vendor.total.toFixed(2)}\n`;
          responseText += `   • Number of Overdue Bills: ${vendor.bills.length}\n`;
          responseText += `   • Oldest Overdue: ${Math.ceil((currentDate.getTime() - Math.min(...vendor.bills.map(b => b.dueDate.getTime()))) / (1000 * 60 * 60 * 24))} days\n\n`;
        });
        
        responseText += `💡 **Recommendation:** Contact these vendors immediately to resolve overdue payments.`;
      } else {
        responseText += `✅ **Great news!** No vendors have overdue payments at this time.`;
      }
      
      return {
        text: responseText
      };
    }

    if (lowerInput.includes('outstanding') && lowerInput.includes('customer')) {
      console.log('AI Assistant: Matched customer outstanding balances query');
      const bills = this.billService.getAllBillsSync();
      const customers = this.customerService.getAllCustomersSync();
      
      const currentYearBills = bills.filter(bill => bill.billDate.getFullYear() === 2025);
      const customersWithOutstanding = currentYearBills
        .filter(bill => bill.balanceAmount > 0)
        .reduce((acc, bill) => {
          if (!acc[bill.customerId]) {
            acc[bill.customerId] = { name: bill.customerName, bills: [], total: 0 };
          }
          acc[bill.customerId].bills.push(bill);
          acc[bill.customerId].total += bill.balanceAmount;
          return acc;
        }, {} as { [key: string]: { name: string; bills: any[]; total: number } });
      
      let responseText = `👥 **Customers with Outstanding Balances:**\n\n`;
      
      if (Object.keys(customersWithOutstanding).length > 0) {
        Object.values(customersWithOutstanding).forEach((customer, index) => {
          responseText += `${index + 1}. **${customer.name}**\n`;
          responseText += `   • Outstanding Amount: $${customer.total.toFixed(2)}\n`;
          responseText += `   • Number of Outstanding Bills: ${customer.bills.length}\n`;
          responseText += `   • Oldest Bill: ${customer.bills.sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime())[0].dueDate.toLocaleDateString()}\n\n`;
        });
        
        responseText += `💡 **Recommendation:** Send payment reminders to these customers.`;
      } else {
        responseText += `✅ **Great news!** All customers are up to date with their payments.`;
      }
      
      return {
        text: responseText
      };
    }

    if (lowerInput.includes('report') || lowerInput.includes('generate')) {
      return {
        text: 'I can generate several types of reports for you:\n\n📋 **Available Reports:**\n• Financial Summary Report\n• Payment Analysis Report\n• Vendor Performance Report\n• Customer Payment Report\n• Overdue Bills Report\n\nWhich type of report would you like me to generate?'
      };
    }

    if (lowerInput.includes('overdue') || lowerInput.includes('outstanding')) {
      return {
        text: '**Overdue Payments Analysis:**\n\n⚠️ **Current Status:**\n• No overdue payments found\n• All bills are within their due dates\n\n📅 **Upcoming Due Dates:**\n• 3 bills due within the next 2 weeks\n• Total amount: $1,387.80\n\n💡 **Recommendation:** Consider setting up automated payment reminders to ensure timely payments.',
        suggestions: ['Set payment reminders', 'Check upcoming due dates', 'Generate overdue report']
      };
    }

    if (lowerInput.includes('customer') && lowerInput.includes('insight')) {
      console.log('AI Assistant: Matched customer insights query');
      const customers = this.customerService.getAllCustomersSync();
      const bills = this.billService.getAllBillsSync();
      const payments = this.paymentService.getAllPaymentsSync();
      
      const currentYearBills = bills.filter(bill => bill.billDate.getFullYear() === 2025);
      const currentYearPayments = payments.filter(payment => payment.paymentDate.getFullYear() === 2025);
      
      const totalCustomers = customers.length;
      const totalBills = currentYearBills.length;
      const totalBillAmount = currentYearBills.reduce((sum, bill) => sum + bill.totalAmount, 0);
      const totalPaidAmount = currentYearBills.reduce((sum, bill) => sum + bill.paidAmount, 0);
      const totalPendingAmount = currentYearBills.reduce((sum, bill) => sum + bill.balanceAmount, 0);
      
      const paymentCompletionRate = totalBillAmount > 0 ? (totalPaidAmount / totalBillAmount * 100) : 0;
      
      let responseText = `**Customer Payment Insights:**\n\n👥 **Customer Overview:**\n`;
      responseText += `• Total Active Customers: ${totalCustomers}\n`;
      responseText += `• Total Bills: ${totalBills}\n`;
      responseText += `• Total Bill Amount: $${totalBillAmount.toFixed(2)}\n`;
      responseText += `• Payment Completion Rate: ${paymentCompletionRate.toFixed(1)}%\n\n`;
      
      responseText += `📊 **Customer Breakdown:**\n`;
      customers.forEach(customer => {
        const customerBills = currentYearBills.filter(bill => bill.customerId === customer.id);
        const customerPayments = currentYearPayments.filter(payment => payment.customerId === customer.id);
        
        const customerBillAmount = customerBills.reduce((sum, bill) => sum + bill.totalAmount, 0);
        const customerPaidAmount = customerBills.reduce((sum, bill) => sum + bill.paidAmount, 0);
        const customerPendingAmount = customerBills.reduce((sum, bill) => sum + bill.balanceAmount, 0);
        
        responseText += `• ${customer.firstName} ${customer.lastName}: ${customerBills.length} bills ($${customerBillAmount.toFixed(2)})`;
        if (customerPendingAmount > 0) {
          responseText += ` - $${customerPendingAmount.toFixed(2)} pending`;
        } else {
          responseText += ` - All paid`;
        }
        responseText += '\n';
      });
      
      responseText += '\n💡 **Insights:** ';
      if (totalPendingAmount > 0) {
        responseText += `${customers.filter(c => currentYearBills.some(b => b.customerId === c.id && b.balanceAmount > 0)).length} customers have pending payments. Consider implementing payment reminders.`;
      } else {
        responseText += 'All customer payments are up to date!';
      }
      
      return {
        text: responseText,
        suggestions: ['Send payment reminders', 'Check customer history', 'Generate customer report', 'Customer analysis']
      };
    }

    // Default response
    console.log('AI Assistant: No specific match found, returning default response');
    return {
      text: 'I understand you\'re asking about: "' + input + '"\n\nI can help you with:\n• Bill status and management\n• Payment analysis and tracking\n• Vendor performance insights\n• Report generation\n• Customer payment patterns\n• Financial summaries\n\nCould you be more specific about what you\'d like to know?',
      suggestions: ['Bill status', 'Payment summary', 'Generate report', 'Vendor analysis']
    };
  }

  clearChat() {
    this.messages = [];
    this.addWelcomeMessage();
  }

  formatTimestamp(timestamp: Date): string {
    return timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
}
