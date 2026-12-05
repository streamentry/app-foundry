import { useMemo, useState } from 'react';
import { newId, parseCustomerForm, type Customer } from '../domain/index.ts';

export interface CustomerPick {
  readonly query: string;
  readonly setQuery: (text: string) => void;
  readonly phone: string;
  readonly setPhone: (text: string) => void;
  readonly selected: Customer | null;
  readonly select: (customer: Customer) => void;
  readonly clear: () => void;
  readonly matches: readonly Customer[];
  /** True when the typed name will be saved as a new customer. */
  readonly isNew: boolean;
  /** The chosen customer, or a validated new one built from the typed name and phone. Throws a RangeError when the name is empty. */
  readonly resolve: () => Customer;
}

const MAX_MATCHES = 5;

/** State for choosing an existing customer or quick-adding one by typing a name. */
export function useCustomerPick(customers: readonly Customer[], initial: Customer | null = null): CustomerPick {
  const [query, setQueryText] = useState(initial?.name ?? '');
  const [phone, setPhone] = useState('');
  const [selected, setSelected] = useState<Customer | null>(initial);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || selected) return [];
    return customers.filter((c) => c.name.toLowerCase().includes(q) || c.phone.includes(q)).slice(0, MAX_MATCHES);
  }, [customers, query, selected]);

  const isNew = selected === null && query.trim().length > 0;

  return {
    query, phone, setPhone, selected, matches, isNew,
    setQuery: (text) => { setQueryText(text); if (selected && text !== selected.name) setSelected(null); },
    select: (customer) => { setSelected(customer); setQueryText(customer.name); },
    clear: () => { setSelected(null); setQueryText(''); setPhone(''); },
    resolve: () => selected ?? parseCustomerForm({ name: query, phone, email: '', address: '' }, newId('c')),
  };
}
