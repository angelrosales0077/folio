export function slugify(text: string): string {
    return text
        .toString()
        .toLowerCase()
        .normalize("NFD") // split an accented letter in the base letter and the acent
        .replace(/[\u0300-\u036f]/g, "") // remove all previously split accents
        .trim()
        .replace(/[\s\W-]+/g, "-") // replace spaces, non-word characters and dashes with a single dash
        .replace(/^-+|-+$/g, ""); // remove leading and trailing dashes
}

export function generateReviewSlug(bookTitle: string, username: string): string {
    const baseSlug = slugify(`${bookTitle}-${username}`);
    const randomSuffix = Math.random().toString(36).substring(2, 6);
    return `${baseSlug}-${randomSuffix}`;
}
