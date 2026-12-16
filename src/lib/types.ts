export interface Item {
  id: string;
  type: 'item';
  name: string;
  amount: number;
}

export interface Folder {
  id: string;
  type: 'folder';
  name: string;
  open: boolean;
  children: Entry[];
}

export type Entry = Item | Folder;

export interface Budget {
  salary: number;
  entries: Entry[];
}
