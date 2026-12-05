export interface MemoryPhoto {
  /** Strict 1-based serial number preserving exact upload order */
  readonly serial: number;
  readonly id: string;
  /** Exact local public path to the uploaded original photograph */
  readonly src: string;
  readonly alt: string;
  readonly naturalWidth: number;
  readonly naturalHeight: number;
}

export const FAVOURITE_PERSON_NAME = 'Isu Raat';

/**
 * Uploaded photographs of Isu Raat kept in their exact original serial order.
 * NEVER shuffle, replace, or reorder these entries.
 */
export const ISU_RAAT_PHOTOS: readonly MemoryPhoto[] = [
  {
    serial: 1,
    id: 'memory-1',
    src: '/assets/aistudio/825271219_122118704211433222_2655241120318947129_n_359d3368.jpg',
    alt: 'Special memory 1 of Isu Raat',
    naturalWidth: 941,
    naturalHeight: 936,
  },
  {
    serial: 2,
    id: 'memory-2',
    src: '/assets/aistudio/825271318_122118967563433222_7885315146750052498_n_7a5bd498.jpg',
    alt: 'Special memory 2 of Isu Raat',
    naturalWidth: 720,
    naturalHeight: 1600,
  },
  {
    serial: 3,
    id: 'memory-3',
    src: '/assets/aistudio/801430343_122113202811433222_6104604457037957406_n_e3ff0082.jpg',
    alt: 'Special memory 3 of Isu Raat',
    naturalWidth: 1145,
    naturalHeight: 1374,
  },
  {
    serial: 4,
    id: 'memory-4',
    src: '/assets/aistudio/797841473_122113241199433222_898663753577381312_n_aacd9e8f.jpg',
    alt: 'Special memory 4 of Isu Raat',
    naturalWidth: 1122,
    naturalHeight: 1402,
  },
  {
    serial: 5,
    id: 'memory-5',
    src: '/assets/aistudio/801101917_122113155069433222_1246389356800142368_n_88c041cb.jpg',
    alt: 'Special memory 5 of Isu Raat',
    naturalWidth: 1086,
    naturalHeight: 1448,
  },
  {
    serial: 6,
    id: 'memory-6',
    src: '/assets/aistudio/795507913_122112296721433222_3353314958332402761_n_e948df6f.jpg',
    alt: 'Special memory 6 of Isu Raat',
    naturalWidth: 1023,
    naturalHeight: 1015,
  },
  {
    serial: 7,
    id: 'memory-7',
    src: '/assets/aistudio/831906398_122117786529433222_1142201812817599607_n_b91f7012.jpg',
    alt: 'Special memory 7 of Isu Raat',
    naturalWidth: 720,
    naturalHeight: 1222,
  },
] as const;
