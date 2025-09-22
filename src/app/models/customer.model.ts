export interface Customer {
  id: string;
  firstName: string;
  lastName: string;
  dateOfBirth: Date;
  gender: Gender;
  email: string;
  phone: string;
  address: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };
  emergencyContact: {
    name: string;
    relationship: string;
    phone: string;
  };
  medicalHistory: string;
  allergies: string[];
  insuranceInfo: {
    provider: string;
    policyNumber: string;
    groupNumber: string;
    effectiveDate: Date;
    expiryDate: Date;
  };
  requirements: CustomerRequirement[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CustomerRequirement {
  id: string;
  testType: string;
  testName: string;
  priority: Priority;
  status: RequirementStatus;
  requestedDate: Date;
  scheduledDate?: Date;
  completedDate?: Date;
  notes: string;
  vendorId?: string;
  estimatedCost?: number;
  actualCost?: number;
}

export enum Gender {
  MALE = 'MALE',
  FEMALE = 'FEMALE',
  OTHER = 'OTHER',
  PREFER_NOT_TO_SAY = 'PREFER_NOT_TO_SAY'
}

export enum Priority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT'
}

export enum RequirementStatus {
  PENDING = 'PENDING',
  SCHEDULED = 'SCHEDULED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED'
}

export interface CustomerFormData {
  firstName: string;
  lastName: string;
  dateOfBirth: Date;
  gender: Gender;
  email: string;
  phone: string;
  address: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };
  emergencyContact: {
    name: string;
    relationship: string;
    phone: string;
  };
  medicalHistory: string;
  allergies: string[];
  insuranceInfo: {
    provider: string;
    policyNumber: string;
    groupNumber: string;
    effectiveDate: Date;
    expiryDate: Date;
  };
  requirements: Omit<CustomerRequirement, 'id'>[];
  isActive: boolean;
}
