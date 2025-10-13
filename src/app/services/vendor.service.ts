import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { Vendor, VendorFormData, TestType } from '../models';
import { DataLoaderService } from './data-loader.service';

@Injectable({
  providedIn: 'root'
})
export class VendorService {
  private vendorsSubject = new BehaviorSubject<Vendor[]>([]);
  public vendors$ = this.vendorsSubject.asObservable();

  private readonly STORAGE_KEY = 'medical_billing_vendors';

  constructor(private dataLoader: DataLoaderService) {
    // Clear only vendor-related localStorage data
    this.clearVendorData();
    this.loadVendorsFromStorage();
    this.loadVendorsFromJSON();
  }

  // Load vendors from JSON files instead of hardcoded test data
  private loadVendorsFromJSON(): void {
    this.dataLoader.loadVendors().subscribe({
      next: (vendors) => {
        console.log('VendorService: Loading vendors from JSON:', vendors.length);
        this.vendorsSubject.next(vendors);
        this.saveVendorsToStorage(vendors);
      },
      error: (error) => {
        console.error('VendorService: Error loading vendors from JSON:', error);
        // Fallback to test data if JSON loading fails
        this.initializeTestData();
      }
    });
  }

  // Clear vendor-specific localStorage data
  private clearVendorData(): void {
    localStorage.removeItem(this.STORAGE_KEY);
  }

  // Utility method to clear all data and reload test data
  clearAndReloadTestData(): void {
    localStorage.removeItem(this.STORAGE_KEY);
    this.vendorsSubject.next([]);
    // Force clear any cached data
    setTimeout(() => {
      this.loadVendorsFromJSON();
    }, 100);
  }

  private loadVendorsFromStorage(): void {
    const stored = localStorage.getItem(this.STORAGE_KEY);
    if (stored) {
      const vendors = JSON.parse(stored).map((v: any) => ({
        ...v,
        createdAt: new Date(v.createdAt),
        updatedAt: new Date(v.updatedAt)
      }));
      this.vendorsSubject.next(vendors);
    }
  }

  private saveVendorsToStorage(vendors: Vendor[]): void {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(vendors));
  }

  getAllVendors(): Observable<Vendor[]> {
    return this.vendors$;
  }

  getAllVendorsSync(): Vendor[] {
    return this.vendorsSubject.value;
  }

  getVendorById(id: string): Vendor | undefined {
    return this.vendorsSubject.value.find(v => v.id === id);
  }

  getActiveVendors(): Vendor[] {
    return this.vendorsSubject.value.filter(v => v.isActive);
  }

  getVendorsByTestType(testType: TestType): Vendor[] {
    return this.vendorsSubject.value.filter(v => 
      v.isActive && v.labDetails.some(lab => lab.testType === testType && lab.isAvailable)
    );
  }

  addVendor(vendorData: VendorFormData): Vendor {
    const newVendor: Vendor = {
      id: this.generateId(),
      ...vendorData,
      labDetails: vendorData.labDetails.map(lab => ({
        ...lab,
        id: this.generateId()
      })),
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const currentVendors = this.vendorsSubject.value;
    const updatedVendors = [...currentVendors, newVendor];
    this.vendorsSubject.next(updatedVendors);
    this.saveVendorsToStorage(updatedVendors);

    return newVendor;
  }

  updateVendor(id: string, vendorData: Partial<VendorFormData>): Vendor | null {
    const currentVendors = this.vendorsSubject.value;
    const vendorIndex = currentVendors.findIndex(v => v.id === id);
    
    if (vendorIndex === -1) {
      return null;
    }

    const updatedVendor: Vendor = {
      ...currentVendors[vendorIndex],
      ...vendorData,
      labDetails: vendorData.labDetails?.map(lab => ({
        ...lab,
        id: this.generateId()
      })) || currentVendors[vendorIndex].labDetails,
      updatedAt: new Date()
    };

    const updatedVendors = [...currentVendors];
    updatedVendors[vendorIndex] = updatedVendor;
    this.vendorsSubject.next(updatedVendors);
    this.saveVendorsToStorage(updatedVendors);

    return updatedVendor;
  }

  deleteVendor(id: string): boolean {
    const currentVendors = this.vendorsSubject.value;
    const updatedVendors = currentVendors.filter(v => v.id !== id);
    
    if (updatedVendors.length === currentVendors.length) {
      return false;
    }

    this.vendorsSubject.next(updatedVendors);
    this.saveVendorsToStorage(updatedVendors);
    return true;
  }

  toggleVendorStatus(id: string): Vendor | null {
    const currentVendors = this.vendorsSubject.value;
    const vendorIndex = currentVendors.findIndex(v => v.id === id);
    
    if (vendorIndex === -1) {
      return null;
    }

    const updatedVendor = {
      ...currentVendors[vendorIndex],
      isActive: !currentVendors[vendorIndex].isActive,
      updatedAt: new Date()
    };

    const updatedVendors = [...currentVendors];
    updatedVendors[vendorIndex] = updatedVendor;
    this.vendorsSubject.next(updatedVendors);
    this.saveVendorsToStorage(updatedVendors);

    return updatedVendor;
  }

  searchVendors(searchTerm: string): Vendor[] {
    const vendors = this.vendorsSubject.value;
    const term = searchTerm.toLowerCase();
    
    return vendors.filter(vendor => 
      vendor.name.toLowerCase().includes(term) ||
      vendor.contactPerson.toLowerCase().includes(term) ||
      vendor.email.toLowerCase().includes(term) ||
      vendor.phone.includes(term) ||
      vendor.labDetails.some(lab => 
        (lab.testName && lab.testName.toLowerCase().includes(term)) ||
        (lab.description && lab.description.toLowerCase().includes(term))
      )
    );
  }

  private generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  private hasOldData(vendors: Vendor[]): boolean {
    // Check if any vendor has 2024 dates
    return vendors.some(vendor => 
      vendor.createdAt.getFullYear() === 2024
    );
  }

  private initializeTestData(): void {
    const currentVendors = this.vendorsSubject.value;
    // Always initialize test data for now - force reload
    if (currentVendors.length === 0 || currentVendors.length !== 6 || this.hasOldData(currentVendors)) {
      const testVendors: Vendor[] = [
        {
          id: 'vendor-1',
          name: 'Dr. Smith Clinic',
          contactPerson: 'Dr. John Smith',
          email: 'john.smith@drsmithclinic.com',
          phone: '555-0101',
          address: {
            street: '123 Medical Plaza',
            city: 'Springfield',
            state: 'IL',
            zipCode: '62701',
            country: 'USA'
          },
          labDetails: [
            {
              id: 'lab-1',
              testType: TestType.BLOOD,
              testName: 'Complete Blood Count',
              description: 'Comprehensive blood analysis',
              price: 85.00,
              duration: '1-2 days',
              isAvailable: true
            }
          ],
          taxId: '41-1234567',
          licenseNumber: 'LIC-001',
          isActive: true,
          createdAt: new Date('2025-09-01'),
          updatedAt: new Date('2025-09-01')
        },
        {
          id: 'vendor-2',
          name: 'ABC Hospital',
          contactPerson: 'Dr. Sarah Wilson',
          email: 'sarah.wilson@abchospital.com',
          phone: '555-0202',
          address: {
            street: '456 Health Center Dr',
            city: 'Chicago',
            state: 'IL',
            zipCode: '60601',
            country: 'USA'
          },
          labDetails: [
            {
              id: 'lab-2',
              testType: TestType.MRI,
              testName: 'Brain MRI',
              description: 'Magnetic Resonance Imaging',
              price: 1200.00,
              duration: '2-3 days',
              isAvailable: true
            }
          ],
          taxId: '34-1234567',
          licenseNumber: 'LIC-002',
          isActive: true,
          createdAt: new Date('2025-09-01'),
          updatedAt: new Date('2025-09-01')
        },
        {
          id: 'vendor-3',
          name: 'City Medical Center',
          contactPerson: 'Dr. Michael Brown',
          email: 'michael.brown@citymedical.com',
          phone: '555-0303',
          address: {
            street: '789 Medical Blvd',
            city: 'Houston',
            state: 'TX',
            zipCode: '77001',
            country: 'USA'
          },
          labDetails: [
            {
              id: 'lab-3',
              testType: TestType.XRAY,
              testName: 'Chest X-Ray',
              description: 'Radiographic Imaging',
              price: 150.00,
              duration: '1 day',
              isAvailable: true
            }
          ],
          taxId: '52-1234567',
          licenseNumber: 'LIC-003',
          isActive: true,
          createdAt: new Date('2025-09-01'),
          updatedAt: new Date('2025-09-01')
        },
        {
          id: 'vendor-4',
          name: 'Family Health Clinic',
          contactPerson: 'Dr. Lisa Davis',
          email: 'lisa.davis@familyhealth.com',
          phone: '555-0404',
          address: {
            street: '321 Wellness Way',
            city: 'Phoenix',
            state: 'AZ',
            zipCode: '85001',
            country: 'USA'
          },
          labDetails: [
            {
              id: 'lab-4',
              testType: TestType.BLOOD,
              testName: 'Basic Metabolic Panel',
              description: 'Basic blood chemistry',
              price: 75.00,
              duration: '1 day',
              isAvailable: true
            }
          ],
          taxId: '86-1234567',
          licenseNumber: 'LIC-004',
          isActive: true,
          createdAt: new Date('2025-09-01'),
          updatedAt: new Date('2025-09-01')
        },
        {
          id: 'vendor-5',
          name: 'Regional Hospital',
          contactPerson: 'Dr. James Taylor',
          email: 'james.taylor@regionalhospital.com',
          phone: '555-0505',
          address: {
            street: '654 Regional Ave',
            city: 'Denver',
            state: 'CO',
            zipCode: '80201',
            country: 'USA'
          },
          labDetails: [
            {
              id: 'lab-5',
              testType: TestType.MRI,
              testName: 'Spine MRI',
              description: 'Spinal imaging',
              price: 1100.00,
              duration: '2-3 days',
              isAvailable: true
            }
          ],
          taxId: '84-1234567',
          licenseNumber: 'LIC-005',
          isActive: true,
          createdAt: new Date('2025-09-01'),
          updatedAt: new Date('2025-09-01')
        },
        {
          id: 'vendor-6',
          name: 'Metro Medical',
          contactPerson: 'Dr. Jennifer Garcia',
          email: 'jennifer.garcia@metromedical.com',
          phone: '555-0606',
          address: {
            street: '987 Metro Plaza',
            city: 'Seattle',
            state: 'WA',
            zipCode: '98101',
            country: 'USA'
          },
          labDetails: [
            {
              id: 'lab-6',
              testType: TestType.XRAY,
              testName: 'Bone X-Ray',
              description: 'Bone imaging',
              price: 120.00,
              duration: '1 day',
              isAvailable: true
            }
          ],
          taxId: '91-1234567',
          licenseNumber: 'LIC-006',
          isActive: true,
          createdAt: new Date('2025-09-01'),
          updatedAt: new Date('2025-09-01')
        }
      ];

      console.log('VendorService: Initializing test data with', testVendors.length, 'vendors');
      this.vendorsSubject.next(testVendors);
      this.saveVendorsToStorage(testVendors);
    }
  }
}
