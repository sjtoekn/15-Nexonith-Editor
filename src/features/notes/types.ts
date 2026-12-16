export type Note = {
  id: string;
  title: string;
  body: string;
  updatedAt: number;
  pinned: boolean;
  favorite: boolean;
  deletedAt: number | null;
};
