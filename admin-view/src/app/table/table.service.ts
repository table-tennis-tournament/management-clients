import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs/internal/Observable';
import { StatusDto } from '../shared/statusdto.model';
import { TableStatus } from '@ttt/shared/table-status/table-status';

@Injectable()
export class TableService {
  private http = inject(HttpClient);

  private allTablesUrl = '/api/v2/tables';

  getAllTables(): Observable<TableStatus[]> {
    return this.http.get<TableStatus[]>(this.allTablesUrl);
  }

  lockTable(tableNr: number): Observable<StatusDto> {
    return this.http.post<StatusDto>(`/api/v2/table/${tableNr}/lock`, null);
  }

  unLockTable(tableNr: number): Observable<StatusDto> {
    return this.http.post<StatusDto>(`/api/v2/table/${tableNr}/unlock`, null);
  }

  getFreeTables(): Observable<TableStatus[]> {
    return this.http.get<TableStatus[]>('/api/v2/tables?free=true');
  }
}
