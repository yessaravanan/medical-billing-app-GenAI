export interface Vendor {
  id: string;
  name: string;
  contactPerson: string;
  email: string;
  phone: string;
  address: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };
  labDetails: LabDetail[];
  taxId: string;
  licenseNumber: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface LabDetail {
  id: string;
  testType: TestType;
  testName: string;
  description: string;
  price: number;
  cost?: number; // Optional cost field for billing
  duration: string; // e.g., "2-3 days", "1 week"
  isAvailable: boolean;
}

export enum TestType {
  ECHO = 'ECHO',
  BLOOD = 'BLOOD',
  URINE = 'URINE',
  XRAY = 'XRAY',
  MRI = 'MRI',
  CT_SCAN = 'CT_SCAN',
  ULTRASOUND = 'ULTRASOUND',
  LABSERVICES = 'LABSERVICES',
  OTHER = 'OTHER'
}

export interface VendorFormData {
  name: string;
  contactPerson: string;
  email: string;
  phone: string;
  address: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };
  labDetails: Omit<LabDetail, 'id'>[];
  taxId: string;
  licenseNumber: string;
  isActive: boolean;
}