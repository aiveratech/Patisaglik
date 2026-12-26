/**
 * Service to fetch pet food data from Open Pet Food Facts API
 * Documentation: https://openfoodfacts.github.io/api-documentation/
 */

export interface PetFoodProduct {
  id: string;
  name: string;
  brand: string;
  ingredients: string;
  nutriments: any;
  imageUrl?: string;
  categories?: string[];
}

export async function searchPetFood(query: string): Promise<PetFoodProduct[]> {
  try {
    // Using the search API for pet food categories
    const url = `https://world-tr.openpetfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(query)}&search_simple=1&action=process&json=1&page_size=5&categories_tags=en:pet-food`;
    
    const response = await fetch(url);
    if (!response.ok) throw new Error('API request failed');
    
    const data = await response.json();
    
    if (!data.products) return [];

    return data.products.map((p: any) => ({
      id: p._id || p.code,
      name: p.product_name || p.product_name_tr || 'Unknown Product',
      brand: p.brands || 'Generic',
      ingredients: p.ingredients_text || p.ingredients_text_tr || 'İçerik bilgisi bulunamadı.',
      nutriments: p.nutriments || {},
      imageUrl: p.image_url || p.image_front_url,
      categories: p.categories_hierarchy || []
    }));
  } catch (error) {
    console.error('Error fetching pet food data:', error);
    return [];
  }
}

export async function getProductByBarcode(barcode: string): Promise<PetFoodProduct | null> {
  try {
    const clean = barcode.trim();
    if (!clean) return null;
    const url = `https://world-tr.openpetfoodfacts.org/api/v0/product/${encodeURIComponent(clean)}.json`;
    const response = await fetch(url);
    if (!response.ok) return null;
    
    const data = await response.json();
    if (data.status !== 1) return null;

    const p = data.product;
    return {
      id: p._id || p.code,
      name: p.product_name || p.product_name_tr || 'Unknown Product',
      brand: p.brands || 'Generic',
      ingredients: p.ingredients_text || p.ingredients_text_tr || 'İçerik bilgisi bulunamadı.',
      nutriments: p.nutriments || {},
      imageUrl: p.image_url || p.image_front_url,
      categories: p.categories_hierarchy || []
    };
  } catch (error) {
    console.error('Error fetching product by barcode:', error);
    return null;
  }
}
