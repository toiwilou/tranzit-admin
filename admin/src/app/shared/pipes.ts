import { formatDate } from '@angular/common';
import { LOCALE_ID, Pipe, PipeTransform, inject } from '@angular/core';

/** 1042 | ref:'USR'  →  #USR-1042 */
@Pipe({ name: 'ref' })
export class RefPipe implements PipeTransform {
  transform(id: number | null | undefined, prefix: string): string {
    return id == null ? '' : `#${prefix}-${String(id).padStart(4, '0')}`;
  }
}

/** Date ISO → « il y a 4 min », « il y a 3 h », « hier », puis date courte. */
@Pipe({ name: 'timeAgo' })
export class TimeAgoPipe implements PipeTransform {
  private readonly locale = inject(LOCALE_ID);

  transform(iso: string | null | undefined): string {
    if (!iso) return '';
    const date = new Date(iso);
    const minutes = Math.round((Date.now() - date.getTime()) / 60000);
    if (minutes < 0) return formatDate(date, 'dd/MM HH:mm', this.locale);
    if (minutes < 1) return "à l'instant";
    if (minutes < 60) return `il y a ${minutes} min`;
    const hours = Math.round(minutes / 60);
    if (hours < 24) return `il y a ${hours} h`;
    const days = Math.round(hours / 24);
    if (days === 1) return 'hier';
    if (days < 7) return `il y a ${days} j`;
    return formatDate(date, 'dd/MM/yyyy', this.locale);
  }
}

/** Nombre de 1 à 7 (ISO) → « lun. » … « dim. » */
@Pipe({ name: 'weekday' })
export class WeekdayPipe implements PipeTransform {
  private static readonly DAYS = ['', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.'];
  transform(days: number[]): string {
    if (days.length === 5 && days.every((d, i) => d === i + 1)) return 'lun.–ven.';
    return days.map((d) => WeekdayPipe.DAYS[d]).join(', ');
  }
}
