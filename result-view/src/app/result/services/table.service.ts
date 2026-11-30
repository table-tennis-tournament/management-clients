import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { TableStatus } from '../../shared/table-status/table-status';

@Injectable({
  providedIn: 'root',
})
export class TableService {
  constructor(private http: HttpClient) {}

  getAllTables(): Observable<TableStatus[]> {
    return this.http.get<TableStatus[]>('/api/v2/tables');
  }
}
