import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { Customer, CustomerFormData, CustomerRequirement, RequirementStatus, Gender, Priority, TestType } from '../models';
import { DataLoaderService } from './data-loader.service';

@Injectable({
  providedIn: 'root'
})
export class CustomerService {
  private customersSubject = new BehaviorSubject<Customer[]>([]);
  public customers$ = this.customersSubject.asObservable();

  private readonly STORAGE_KEY = 'medical_billing_customers';

  constructor(private dataLoader: DataLoaderService) {
    // Clear only customer-related localStorage data
    this.clearCustomerData();
    this.loadCustomersFromStorage();
    this.loadCustomersFromJSON();
  }

  // Load customers from JSON files instead of hardcoded test data
  private loadCustomersFromJSON(): void {
    this.dataLoader.loadCustomers().subscribe({
      next: (customers) => {
        console.log('CustomerService: Loading customers from JSON:', customers.length);
        this.customersSubject.next(customers);
        this.saveCustomersToStorage(customers);
      },
      error: (error) => {
        console.error('CustomerService: Error loading customers from JSON:', error);
        // Fallback to test data if JSON loading fails
        this.initializeTestData();
      }
    });
  }

  // Clear customer-specific localStorage data
  private clearCustomerData(): void {
    localStorage.removeItem(this.STORAGE_KEY);
  }

  // Utility method to clear all data and reload test data
  clearAndReloadTestData(): void {
    localStorage.removeItem(this.STORAGE_KEY);
    this.customersSubject.next([]);
    // Force clear any cached data
    setTimeout(() => {
      this.loadCustomersFromJSON();
    }, 100);
  }

  private loadCustomersFromStorage(): void {
    const stored = localStorage.getItem(this.STORAGE_KEY);
    if (stored) {
      const customers = JSON.parse(stored).map((c: any) => ({
        ...c,
        dateOfBirth: new Date(c.dateOfBirth),
        insuranceInfo: {
          ...c.insuranceInfo,
          effectiveDate: new Date(c.insuranceInfo.effectiveDate),
          expiryDate: new Date(c.insuranceInfo.expiryDate)
        },
        requirements: c.requirements.map((req: any) => ({
          ...req,
          requestedDate: new Date(req.requestedDate),
          scheduledDate: req.scheduledDate ? new Date(req.scheduledDate) : undefined,
          completedDate: req.completedDate ? new Date(req.completedDate) : undefined
        })),
        createdAt: new Date(c.createdAt),
        updatedAt: new Date(c.updatedAt)
      }));
      this.customersSubject.next(customers);
    }
  }

  private saveCustomersToStorage(customers: Customer[]): void {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(customers));
  }

  getAllCustomers(): Observable<Customer[]> {
    return this.customers$;
  }

  getAllCustomersSync(): Customer[] {
    return this.customersSubject.value;
  }

  getCustomerById(id: string): Customer | undefined {
    return this.customersSubject.value.find(c => c.id === id);
  }

  getActiveCustomers(): Customer[] {
    return this.customersSubject.value.filter(c => c.isActive);
  }

  addCustomer(customerData: CustomerFormData): Customer {
    const newCustomer: Customer = {
      id: this.generateId(),
      ...customerData,
      requirements: customerData.requirements.map(req => ({
        ...req,
        id: this.generateId()
      })),
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const currentCustomers = this.customersSubject.value;
    const updatedCustomers = [...currentCustomers, newCustomer];
    this.customersSubject.next(updatedCustomers);
    this.saveCustomersToStorage(updatedCustomers);

    return newCustomer;
  }

  updateCustomer(id: string, customerData: Partial<CustomerFormData>): Customer | null {
    const currentCustomers = this.customersSubject.value;
    const customerIndex = currentCustomers.findIndex(c => c.id === id);
    
    if (customerIndex === -1) {
      return null;
    }

    const updatedCustomer: Customer = {
      ...currentCustomers[customerIndex],
      ...customerData,
      requirements: customerData.requirements?.map(req => ({
        ...req,
        id: this.generateId()
      })) || currentCustomers[customerIndex].requirements,
      updatedAt: new Date()
    };

    const updatedCustomers = [...currentCustomers];
    updatedCustomers[customerIndex] = updatedCustomer;
    this.customersSubject.next(updatedCustomers);
    this.saveCustomersToStorage(updatedCustomers);

    return updatedCustomer;
  }

  deleteCustomer(id: string): boolean {
    const currentCustomers = this.customersSubject.value;
    const updatedCustomers = currentCustomers.filter(c => c.id !== id);
    
    if (updatedCustomers.length === currentCustomers.length) {
      return false;
    }

    this.customersSubject.next(updatedCustomers);
    this.saveCustomersToStorage(updatedCustomers);
    return true;
  }

  addCustomerRequirement(customerId: string, requirement: Omit<CustomerRequirement, 'id'>): Customer | null {
    const currentCustomers = this.customersSubject.value;
    const customerIndex = currentCustomers.findIndex(c => c.id === customerId);
    
    if (customerIndex === -1) {
      return null;
    }

    const newRequirement: CustomerRequirement = {
      ...requirement,
      id: this.generateId()
    };

    const updatedCustomer = {
      ...currentCustomers[customerIndex],
      requirements: [...currentCustomers[customerIndex].requirements, newRequirement],
      updatedAt: new Date()
    };

    const updatedCustomers = [...currentCustomers];
    updatedCustomers[customerIndex] = updatedCustomer;
    this.customersSubject.next(updatedCustomers);
    this.saveCustomersToStorage(updatedCustomers);

    return updatedCustomer;
  }

  updateCustomerRequirement(customerId: string, requirementId: string, requirementData: Partial<CustomerRequirement>): Customer | null {
    const currentCustomers = this.customersSubject.value;
    const customerIndex = currentCustomers.findIndex(c => c.id === customerId);
    
    if (customerIndex === -1) {
      return null;
    }

    const customer = currentCustomers[customerIndex];
    const requirementIndex = customer.requirements.findIndex(r => r.id === requirementId);
    
    if (requirementIndex === -1) {
      return null;
    }

    const updatedRequirement = {
      ...customer.requirements[requirementIndex],
      ...requirementData
    };

    const updatedCustomer = {
      ...customer,
      requirements: customer.requirements.map((req, index) => 
        index === requirementIndex ? updatedRequirement : req
      ),
      updatedAt: new Date()
    };

    const updatedCustomers = [...currentCustomers];
    updatedCustomers[customerIndex] = updatedCustomer;
    this.customersSubject.next(updatedCustomers);
    this.saveCustomersToStorage(updatedCustomers);

    return updatedCustomer;
  }

  getCustomersByRequirementStatus(status: RequirementStatus): Customer[] {
    return this.customersSubject.value.filter(customer =>
      customer.requirements.some(req => req.status === status)
    );
  }

  searchCustomers(searchTerm: string): Customer[] {
    const customers = this.customersSubject.value;
    const term = searchTerm.toLowerCase();
    
    console.log('CustomerService: Searching for:', searchTerm);
    console.log('CustomerService: Total customers available:', customers.length);
    console.log('CustomerService: First few customers:', customers.slice(0, 3).map(c => ({ name: `${c.firstName} ${c.lastName}`, isActive: c.isActive })));
    
    const results = customers.filter(customer => 
      customer.firstName.toLowerCase().includes(term) ||
      customer.lastName.toLowerCase().includes(term) ||
      customer.email.toLowerCase().includes(term) ||
      customer.phone.includes(term) ||
      customer.insuranceInfo.provider.toLowerCase().includes(term) ||
      customer.requirements.some(req => 
        (req.testName && req.testName.toLowerCase().includes(term)) ||
        (req.notes && req.notes.toLowerCase().includes(term))
      )
    );
    
    console.log('CustomerService: Search results:', results.length);
    return results;
  }

  private generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  private hasOldData(customers: Customer[]): boolean {
    // Check if any customer has 2024 dates
    return customers.some(customer => 
      customer.createdAt.getFullYear() === 2024 ||
      customer.requirements.some(req => req.requestedDate.getFullYear() === 2024)
    );
  }

  private initializeTestData(): void {
    const currentCustomers = this.customersSubject.value;
    // Always initialize test data for now - force reload
    if (currentCustomers.length === 0 || currentCustomers.length !== 13 || this.hasOldData(currentCustomers)) {
      const testCustomers: Customer[] = [
        {
          id: 'customer-1',
          firstName: 'Harry',
          lastName: 'Potter',
          dateOfBirth: new Date('1980-07-31'),
          gender: Gender.MALE,
          email: 'harry.potter@hogwarts.com',
          phone: '555-0101',
          address: {
            street: '4 Privet Drive',
            city: 'Little Whinging',
            state: 'Surrey',
            zipCode: '12345',
            country: 'UK'
          },
          emergencyContact: {
            name: 'Petunia Dursley',
            relationship: 'Aunt',
            phone: '555-0102'
          },
          medicalHistory: 'Scar on forehead, survived Avada Kedavra curse',
          allergies: ['Dementors'],
          insuranceInfo: {
            provider: 'Hogwarts Medical',
            policyNumber: 'HP001',
            groupNumber: 'GRYFFINDOR',
            effectiveDate: new Date('1991-09-01'),
            expiryDate: new Date('1998-06-30')
          },
          requirements: [
            {
              id: 'req-1',
              testType: TestType.BLOOD,
              testName: 'Complete Blood Count',
              priority: Priority.MEDIUM,
              status: RequirementStatus.PENDING,
              requestedDate: new Date('2025-09-15'),
              notes: 'Routine checkup'
            }
          ],
          isActive: true,
          createdAt: new Date('2025-09-01'),
          updatedAt: new Date('2025-09-01')
        },
        {
          id: 'customer-2',
          firstName: 'Hermione',
          lastName: 'Granger',
          dateOfBirth: new Date('1979-09-19'),
          gender: Gender.FEMALE,
          email: 'hermione.granger@hogwarts.com',
          phone: '555-0103',
          address: {
            street: '8 Heathgate',
            city: 'Hampstead Garden Suburb',
            state: 'London',
            zipCode: 'NW11 7LL',
            country: 'UK'
          },
          emergencyContact: {
            name: 'Jean Granger',
            relationship: 'Mother',
            phone: '555-0104'
          },
          medicalHistory: 'Excellent health, regular dental care',
          allergies: [],
          insuranceInfo: {
            provider: 'Hogwarts Medical',
            policyNumber: 'HG002',
            groupNumber: 'GRYFFINDOR',
            effectiveDate: new Date('1991-09-01'),
            expiryDate: new Date('1998-06-30')
          },
          requirements: [
            {
              id: 'req-2',
              testType: TestType.MRI,
              testName: 'Brain MRI',
              priority: Priority.HIGH,
              status: RequirementStatus.PENDING,
              requestedDate: new Date('2025-09-20'),
              notes: 'Brain imaging study'
            }
          ],
          isActive: true,
          createdAt: new Date('2025-09-01'),
          updatedAt: new Date('2025-09-01')
        },
        {
          id: 'customer-3',
          firstName: 'Ron',
          lastName: 'Weasley',
          dateOfBirth: new Date('1980-03-01'),
          gender: Gender.MALE,
          email: 'ron.weasley@hogwarts.com',
          phone: '555-0105',
          address: {
            street: 'The Burrow',
            city: 'Ottery St Catchpole',
            state: 'Devon',
            zipCode: 'EX11 1AA',
            country: 'UK'
          },
          emergencyContact: {
            name: 'Molly Weasley',
            relationship: 'Mother',
            phone: '555-0106'
          },
          medicalHistory: 'Broken arm in 1992, generally healthy',
          allergies: ['Spiders'],
          insuranceInfo: {
            provider: 'Hogwarts Medical',
            policyNumber: 'RW003',
            groupNumber: 'GRYFFINDOR',
            effectiveDate: new Date('1991-09-01'),
            expiryDate: new Date('1998-06-30')
          },
          requirements: [
            {
              id: 'req-3',
              testType: TestType.XRAY,
              testName: 'Chest X-Ray',
              priority: Priority.MEDIUM,
              status: RequirementStatus.COMPLETED,
              requestedDate: new Date('2025-09-10'),
              scheduledDate: new Date('2025-09-11'),
              completedDate: new Date('2025-09-11'),
              notes: 'Chest examination'
            }
          ],
          isActive: true,
          createdAt: new Date('2025-09-01'),
          updatedAt: new Date('2025-09-01')
        },
        // Breaking Bad Characters
        {
          id: 'customer-4',
          firstName: 'Walter',
          lastName: 'White',
          dateOfBirth: new Date('1958-09-07'),
          gender: Gender.MALE,
          email: 'walter.white@email.com',
          phone: '555-0201',
          address: {
            street: '308 Negra Arroyo Lane',
            city: 'Albuquerque',
            state: 'New Mexico',
            zipCode: '87104',
            country: 'USA'
          },
          emergencyContact: {
            name: 'Skyler White',
            relationship: 'Wife',
            phone: '555-0202'
          },
          medicalHistory: 'Lung cancer diagnosis, chemotherapy treatment',
          allergies: ['Chemotherapy drugs'],
          insuranceInfo: {
            provider: 'Blue Cross Blue Shield',
            policyNumber: 'WW004',
            groupNumber: 'TEACHERS',
            effectiveDate: new Date('2020-01-01'),
            expiryDate: new Date('2025-12-31')
          },
          requirements: [
            {
              id: 'req-4',
              testType: TestType.BLOOD,
              testName: 'Cancer Marker Test',
              priority: Priority.HIGH,
              status: RequirementStatus.PENDING,
              requestedDate: new Date('2025-09-15'),
              notes: 'Monitor cancer progression'
            }
          ],
          isActive: true,
          createdAt: new Date('2025-09-01'),
          updatedAt: new Date('2025-09-01')
        },
        {
          id: 'customer-5',
          firstName: 'Jesse',
          lastName: 'Pinkman',
          dateOfBirth: new Date('1984-09-24'),
          gender: Gender.MALE,
          email: 'jesse.pinkman@email.com',
          phone: '555-0203',
          address: {
            street: '9809 Margo Street',
            city: 'Albuquerque',
            state: 'New Mexico',
            zipCode: '87111',
            country: 'USA'
          },
          emergencyContact: {
            name: 'Adam Pinkman',
            relationship: 'Brother',
            phone: '555-0204'
          },
          medicalHistory: 'Substance abuse history, rehabilitation',
          allergies: ['Latex'],
          insuranceInfo: {
            provider: 'Medicaid',
            policyNumber: 'JP005',
            groupNumber: 'MEDICAID',
            effectiveDate: new Date('2023-01-01'),
            expiryDate: new Date('2025-12-31')
          },
          requirements: [
            {
              id: 'req-5',
              testType: TestType.BLOOD,
              testName: 'Drug Screening',
              priority: Priority.MEDIUM,
              status: RequirementStatus.COMPLETED,
              requestedDate: new Date('2025-09-10'),
              scheduledDate: new Date('2025-09-11'),
              completedDate: new Date('2025-09-11'),
              notes: 'Rehabilitation monitoring'
            }
          ],
          isActive: true,
          createdAt: new Date('2025-09-01'),
          updatedAt: new Date('2025-09-01')
        },
        {
          id: 'customer-6',
          firstName: 'Skyler',
          lastName: 'White',
          dateOfBirth: new Date('1970-08-11'),
          gender: Gender.FEMALE,
          email: 'skyler.white@email.com',
          phone: '555-0205',
          address: {
            street: '308 Negra Arroyo Lane',
            city: 'Albuquerque',
            state: 'New Mexico',
            zipCode: '87104',
            country: 'USA'
          },
          emergencyContact: {
            name: 'Marie Schrader',
            relationship: 'Sister',
            phone: '555-0206'
          },
          medicalHistory: 'Pregnancy history, regular checkups',
          allergies: ['Penicillin'],
          insuranceInfo: {
            provider: 'Blue Cross Blue Shield',
            policyNumber: 'SW006',
            groupNumber: 'TEACHERS',
            effectiveDate: new Date('2020-01-01'),
            expiryDate: new Date('2025-12-31')
          },
          requirements: [
            {
              id: 'req-6',
              testType: TestType.BLOOD,
              testName: 'Pregnancy Test',
              priority: Priority.HIGH,
              status: RequirementStatus.PENDING,
              requestedDate: new Date('2025-09-20'),
              notes: 'Prenatal care'
            }
          ],
          isActive: true,
          createdAt: new Date('2025-09-01'),
          updatedAt: new Date('2025-09-01')
        },
        {
          id: 'customer-7',
          firstName: 'Hank',
          lastName: 'Schrader',
          dateOfBirth: new Date('1966-03-15'),
          gender: Gender.MALE,
          email: 'hank.schrader@email.com',
          phone: '555-0207',
          address: {
            street: '1234 Desert View Drive',
            city: 'Albuquerque',
            state: 'New Mexico',
            zipCode: '87120',
            country: 'USA'
          },
          emergencyContact: {
            name: 'Marie Schrader',
            relationship: 'Wife',
            phone: '555-0208'
          },
          medicalHistory: 'DEA agent, stress-related conditions',
          allergies: [],
          insuranceInfo: {
            provider: 'Federal Employee Health Benefits',
            policyNumber: 'HS007',
            groupNumber: 'DEA',
            effectiveDate: new Date('2018-01-01'),
            expiryDate: new Date('2025-12-31')
          },
          requirements: [
            {
              id: 'req-7',
              testType: TestType.MRI,
              testName: 'Spine MRI',
              priority: Priority.HIGH,
              status: RequirementStatus.PENDING,
              requestedDate: new Date('2025-09-18'),
              notes: 'Back injury from work'
            }
          ],
          isActive: true,
          createdAt: new Date('2025-09-01'),
          updatedAt: new Date('2025-09-01')
        },
        {
          id: 'customer-8',
          firstName: 'Marie',
          lastName: 'Schrader',
          dateOfBirth: new Date('1972-11-22'),
          gender: Gender.FEMALE,
          email: 'marie.schrader@email.com',
          phone: '555-0209',
          address: {
            street: '1234 Desert View Drive',
            city: 'Albuquerque',
            state: 'New Mexico',
            zipCode: '87120',
            country: 'USA'
          },
          emergencyContact: {
            name: 'Hank Schrader',
            relationship: 'Husband',
            phone: '555-0210'
          },
          medicalHistory: 'Kleptomania, therapy sessions',
          allergies: ['Shellfish'],
          insuranceInfo: {
            provider: 'Federal Employee Health Benefits',
            policyNumber: 'MS008',
            groupNumber: 'DEA',
            effectiveDate: new Date('2018-01-01'),
            expiryDate: new Date('2025-12-31')
          },
          requirements: [
            {
              id: 'req-8',
              testType: TestType.BLOOD,
              testName: 'Mental Health Panel',
              priority: Priority.MEDIUM,
              status: RequirementStatus.COMPLETED,
              requestedDate: new Date('2025-09-05'),
              scheduledDate: new Date('2025-09-06'),
              completedDate: new Date('2025-09-06'),
              notes: 'Therapy monitoring'
            }
          ],
          isActive: true,
          createdAt: new Date('2025-09-01'),
          updatedAt: new Date('2025-09-01')
        },
        {
          id: 'customer-9',
          firstName: 'Saul',
          lastName: 'Goodman',
          dateOfBirth: new Date('1960-11-12'),
          gender: Gender.MALE,
          email: 'saul.goodman@email.com',
          phone: '555-0211',
          address: {
            street: '9800 Montgomery Blvd NE',
            city: 'Albuquerque',
            state: 'New Mexico',
            zipCode: '87111',
            country: 'USA'
          },
          emergencyContact: {
            name: 'Kim Wexler',
            relationship: 'Colleague',
            phone: '555-0212'
          },
          medicalHistory: 'High stress job, irregular sleep',
          allergies: ['Nuts'],
          insuranceInfo: {
            provider: 'Aetna',
            policyNumber: 'SG009',
            groupNumber: 'LAWYERS',
            effectiveDate: new Date('2019-01-01'),
            expiryDate: new Date('2025-12-31')
          },
          requirements: [
            {
              id: 'req-9',
              testType: TestType.BLOOD,
              testName: 'Stress Hormone Test',
              priority: Priority.MEDIUM,
              status: RequirementStatus.PENDING,
              requestedDate: new Date('2025-09-22'),
              notes: 'Stress management'
            }
          ],
          isActive: true,
          createdAt: new Date('2025-09-01'),
          updatedAt: new Date('2025-09-01')
        },
        {
          id: 'customer-10',
          firstName: 'Gustavo',
          lastName: 'Fring',
          dateOfBirth: new Date('1958-04-26'),
          gender: Gender.MALE,
          email: 'gustavo.fring@email.com',
          phone: '555-0213',
          address: {
            street: '1213 Jefferson Street NE',
            city: 'Albuquerque',
            state: 'New Mexico',
            zipCode: '87110',
            country: 'USA'
          },
          emergencyContact: {
            name: 'Max Arciniega',
            relationship: 'Business Partner',
            phone: '555-0214'
          },
          medicalHistory: 'Business owner, regular health checkups',
          allergies: [],
          insuranceInfo: {
            provider: 'UnitedHealth',
            policyNumber: 'GF010',
            groupNumber: 'BUSINESS',
            effectiveDate: new Date('2017-01-01'),
            expiryDate: new Date('2025-12-31')
          },
          requirements: [
            {
              id: 'req-10',
              testType: TestType.BLOOD,
              testName: 'Executive Health Panel',
              priority: Priority.MEDIUM,
              status: RequirementStatus.COMPLETED,
              requestedDate: new Date('2025-09-08'),
              scheduledDate: new Date('2025-09-09'),
              completedDate: new Date('2025-09-09'),
              notes: 'Annual executive physical'
            }
          ],
          isActive: true,
          createdAt: new Date('2025-09-01'),
          updatedAt: new Date('2025-09-01')
        },
        {
          id: 'customer-11',
          firstName: 'Mike',
          lastName: 'Ehrmantraut',
          dateOfBirth: new Date('1944-05-13'),
          gender: Gender.MALE,
          email: 'mike.ehrmantraut@email.com',
          phone: '555-0215',
          address: {
            street: '4567 Mesa Verde Drive',
            city: 'Albuquerque',
            state: 'New Mexico',
            zipCode: '87120',
            country: 'USA'
          },
          emergencyContact: {
            name: 'Stacey Ehrmantraut',
            relationship: 'Daughter-in-law',
            phone: '555-0216'
          },
          medicalHistory: 'Former police officer, age-related conditions',
          allergies: ['Aspirin'],
          insuranceInfo: {
            provider: 'Medicare',
            policyNumber: 'ME011',
            groupNumber: 'MEDICARE',
            effectiveDate: new Date('2009-01-01'),
            expiryDate: new Date('2025-12-31')
          },
          requirements: [
            {
              id: 'req-11',
              testType: TestType.XRAY,
              testName: 'Knee X-Ray',
              priority: Priority.MEDIUM,
              status: RequirementStatus.PENDING,
              requestedDate: new Date('2025-09-25'),
              notes: 'Knee pain evaluation'
            }
          ],
          isActive: true,
          createdAt: new Date('2025-09-01'),
          updatedAt: new Date('2025-09-01')
        },
        {
          id: 'customer-12',
          firstName: 'Lydia',
          lastName: 'Rodarte-Quayle',
          dateOfBirth: new Date('1975-08-30'),
          gender: Gender.FEMALE,
          email: 'lydia.rodarte@email.com',
          phone: '555-0217',
          address: {
            street: '7890 Sandia Heights Blvd',
            city: 'Albuquerque',
            state: 'New Mexico',
            zipCode: '87122',
            country: 'USA'
          },
          emergencyContact: {
            name: 'Madrigal Electromotive',
            relationship: 'Employer',
            phone: '555-0218'
          },
          medicalHistory: 'Corporate executive, high stress',
          allergies: ['Dust mites'],
          insuranceInfo: {
            provider: 'Cigna',
            policyNumber: 'LR012',
            groupNumber: 'CORPORATE',
            effectiveDate: new Date('2020-01-01'),
            expiryDate: new Date('2025-12-31')
          },
          requirements: [
            {
              id: 'req-12',
              testType: TestType.BLOOD,
              testName: 'Executive Stress Panel',
              priority: Priority.HIGH,
              status: RequirementStatus.PENDING,
              requestedDate: new Date('2025-09-28'),
              notes: 'Corporate health assessment'
            }
          ],
          isActive: true,
          createdAt: new Date('2025-09-01'),
          updatedAt: new Date('2025-09-01')
        },
        {
          id: 'customer-13',
          firstName: 'Todd',
          lastName: 'Alquist',
          dateOfBirth: new Date('1988-12-15'),
          gender: Gender.MALE,
          email: 'todd.alquist@email.com',
          phone: '555-0219',
          address: {
            street: '3210 Candelaria Road',
            city: 'Albuquerque',
            state: 'New Mexico',
            zipCode: '87107',
            country: 'USA'
          },
          emergencyContact: {
            name: 'Jack Welker',
            relationship: 'Uncle',
            phone: '555-0220'
          },
          medicalHistory: 'Young adult, generally healthy',
          allergies: ['Pollen'],
          insuranceInfo: {
            provider: 'Blue Cross Blue Shield',
            policyNumber: 'TA013',
            groupNumber: 'INDIVIDUAL',
            effectiveDate: new Date('2023-01-01'),
            expiryDate: new Date('2025-12-31')
          },
          requirements: [
            {
              id: 'req-13',
              testType: TestType.BLOOD,
              testName: 'Routine Blood Work',
              priority: Priority.LOW,
              status: RequirementStatus.COMPLETED,
              requestedDate: new Date('2025-09-12'),
              scheduledDate: new Date('2025-09-13'),
              completedDate: new Date('2025-09-13'),
              notes: 'Annual physical'
            }
          ],
          isActive: true,
          createdAt: new Date('2025-09-01'),
          updatedAt: new Date('2025-09-01')
        }
      ];

      console.log('CustomerService: Initializing test data with', testCustomers.length, 'customers');
      this.customersSubject.next(testCustomers);
      this.saveCustomersToStorage(testCustomers);
    }
  }
}
