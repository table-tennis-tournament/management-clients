import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ResultTable } from '../data/table';

@Injectable({
  providedIn: 'root',
})
export class TableService {
  constructor(private http: HttpClient) {}

  getAllTables(): Observable<ResultTable[]> {
    return this.http.get<ResultTable[]>('/api/v2/table/all');
  }
}
