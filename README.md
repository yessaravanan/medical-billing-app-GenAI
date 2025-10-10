# Medical Billing System

A modern, robust web application built with Angular 20.3 for managing medical billing operations. This system provides comprehensive functionality for managing vendors, customers, bills, and payments in a healthcare environment with AI-powered analytics and insights.

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm start

# Build for production
npm run build
```

## 📁 Project Structure

```
src/
├── app/
│   ├── components/          # Shared components
│   ├── pages/             # Feature pages (dashboard, bills, payments, etc.)
│   ├── services/          # Business logic services
│   ├── models/           # TypeScript interfaces
│   └── pipes/            # Custom pipes
├── assets/
│   └── data/             # JSON data files
└── environments/         # Environment configurations

archive/                  # Archived documentation and scripts
├── documentation/        # Development docs and guides
├── python_scripts/      # Data generation scripts
├── backups/            # Data backups
└── debug_files/        # Test and utility files
```

## Features

### 🏥 Vendor Management
- **Add/Edit/View Vendors**: Complete vendor information management
- **Lab Details**: Track specific medical tests (Echo, Blood, Urine, X-Ray, MRI, CT Scan, Ultrasound)
- **Contact Information**: Full contact details and address management
- **Status Management**: Activate/deactivate vendors
- **Search & Filter**: Find vendors quickly with advanced search

### 👥 Customer Management
- **Patient Data**: Complete patient information and medical history
- **Requirements Tracking**: Manage patient test requirements and priorities
- **Insurance Information**: Track insurance details and coverage
- **Emergency Contacts**: Store emergency contact information
- **Allergy Management**: Track patient allergies and medical conditions
- **Test Data**: Includes 13 customers (Harry Potter & Breaking Bad characters)

### 💰 Billing System
- **Bill Creation**: Generate bills for medical services
- **Line Items**: Detailed billing with test-specific pricing
- **Status Tracking**: Track bill status (Draft, Pending, Sent, Paid, Overdue)
- **Payment Integration**: Link bills with payment records
- **Financial Reports**: Comprehensive billing analytics
- **Test Data**: 15 sample bills with realistic medical scenarios

### 💳 Payment Management
- **Multiple Payment Methods**: Check, EFT, Cash, Credit Card, Wire Transfer
- **Check Details**: Track check numbers, bank information, clearance dates
- **EFT Details**: Electronic fund transfer tracking with transaction IDs
- **Payment Status**: Track payment processing status
- **Financial Summary**: Complete payment analytics and reporting
- **Test Data**: 12 sample payments with various methods and statuses

### 📊 Dashboard & Analytics
- **Modern Dashboard**: Interactive charts and metrics
- **Revenue Charts**: Monthly claims and vendor performance
- **Key Metrics**: Vendor count, pending amounts, payment status
- **Interactive Filters**: Time range and vendor filtering
- **Real-time Data**: Live updates from all services

### 🤖 GenAI Assistant
- **Smart Queries**: Natural language queries about your data
- **Real-time Responses**: Get instant answers about customers, bills, payments
- **Data Insights**: Ask questions like "How many active vendors?" or "Show pending payments"
- **Quick Actions**: Common queries with suggested responses

### 📈 Comprehensive Reports
- **Billing Reports**: Detailed bill analysis with date filtering
- **Payment Reports**: Payment tracking and method analysis
- **Financial Summary**: Complete financial overview with outstanding amounts
- **Vendor Performance**: Vendor analytics and service tracking
- **Customer Analysis**: Customer demographics and requirement tracking

## 🛠️ Technology Stack

- **Frontend**: Angular 20.3 with TypeScript
- **UI Framework**: Angular Material 20.2.4
- **Charts**: Chart.js 4.5.0 with ng2-charts 5.0.4
- **AI Integration**: Gemini API, OpenAI API
- **State Management**: RxJS Observables with BehaviorSubject
- **Data Persistence**: Local Storage with automatic data reload
- **Styling**: SCSS with responsive design and modern gradients
- **Architecture**: Standalone components with lazy loading
- **Testing**: Comprehensive test data with Harry Potter & Breaking Bad characters

## 🤖 AI Features

- **GenAI Assistant**: Intelligent query processing with Gemini API
- **Analytics Dashboard**: AI-powered insights and predictions
- **Price Anomaly Detection**: Automated price spike identification
- **Financial Health Analysis**: AI-driven financial metrics

## Getting Started

### Prerequisites
- Node.js (v16 or higher)
- npm (v8 or higher)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd medical-billing-app
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm start
   ```

4. **Open your browser**
   Navigate to `http://localhost:4200`

### Build for Production

```bash
npm run build
```

## Project Structure

```
src/
├── app/
│   ├── models/           # TypeScript interfaces and enums
│   ├── services/         # Angular services for data management
│   ├── pages/           # Feature modules
│   │   ├── dashboard/   # Dashboard component
│   │   ├── vendors/     # Vendor management
│   │   ├── customers/   # Customer management
│   │   ├── bills/       # Billing system
│   │   └── payments/    # Payment tracking
│   ├── components/      # Reusable components
│   └── app.routes.ts    # Main routing configuration
├── styles.scss          # Global styles and Material theme
└── index.html           # Main HTML file
```

## Key Features

### 🎨 Modern UI/UX
- **Material Design**: Clean, professional interface
- **Responsive Design**: Works on desktop, tablet, and mobile
- **Dark/Light Theme**: Customizable color schemes
- **Intuitive Navigation**: Easy-to-use interface

### 📊 Dashboard Analytics
- **Summary Cards**: Key metrics at a glance
- **Recent Activity**: Latest vendors, customers, bills, and payments
- **Financial Overview**: Revenue and payment summaries
- **Quick Actions**: Fast access to common tasks

### 🔍 Advanced Search
- **Global Search**: Search across all entities
- **Filter Options**: Multiple filter criteria
- **Sort Capabilities**: Sort by various fields
- **Real-time Results**: Instant search results

### 💾 Data Management
- **Local Storage**: Data persists between sessions
- **CRUD Operations**: Create, Read, Update, Delete
- **Data Validation**: Comprehensive form validation
- **Error Handling**: User-friendly error messages

## Usage

### Adding a Vendor
1. Navigate to **Vendors** → **Add Vendor**
2. Fill in basic information (name, contact, email, phone)
3. Add address details
4. Configure lab services with pricing and availability
5. Save the vendor

### Managing Customers
1. Go to **Customers** → **Add Customer**
2. Enter patient information and medical history
3. Add insurance details
4. Set up test requirements
5. Save customer data

### Creating Bills
1. Navigate to **Bills** → **Create Bill**
2. Select customer and vendor
3. Add line items for services
4. Set billing dates and terms
5. Generate and send bill

### Recording Payments
1. Go to **Payments** → **Record Payment**
2. Select the bill to pay
3. Choose payment method
4. Add payment details (check/EFT info)
5. Process payment

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For support and questions, please contact the development team.

---

**Built with ❤️ using Angular and Material Design**