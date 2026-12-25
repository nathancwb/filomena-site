import { existsSync } from 'node:fs';

/** Usa a versao .webp da capa quando ela existe ao lado do .png (bem mais leve no celular). */
export function capa(caminho?: string) {
    if (!caminho) return '/assets/images/fachada-filomena.webp';
    const leve = caminho.replace(/\.png$/i, '.webp');
    return leve !== caminho && existsSync(`public${leve}`) ? leve : caminho;
}
