export type Book = {
  id: number;
  title: string;
  author: string;
}

export type Library = {
  nextId: number;
  books: Book[];
}