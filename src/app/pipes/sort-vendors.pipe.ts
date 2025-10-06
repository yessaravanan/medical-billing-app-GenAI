import { Pipe, PipeTransform } from '@angular/core';
import { Vendor } from '../models/vendor.model';

@Pipe({
  name: 'sortVendors'
})
export class SortVendorsPipe implements PipeTransform {
  transform(vendors: Vendor[]): Vendor[] {
    if (!vendors) {
      return [];
    }
    
    return vendors.sort((a, b) => {
      return a.name.localeCompare(b.name);
    });
  }
}
