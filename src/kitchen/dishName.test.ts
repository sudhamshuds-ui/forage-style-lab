import { describe, expect, it } from 'vitest';
import { dishName } from './dishName';
import world from '../dishes/worldDishes.json';

describe("a dish's name on the page", () => {
  it('is in sentence case, with real names left alone', () => {
    expect(dishName('Strawberry Cream Pancakes')).toBe('Strawberry cream pancakes');
    expect(dishName('Chicken Caesar Salad')).toBe('Chicken Caesar salad');
    expect(dishName("Duck a l'Orange")).toBe("Duck a l'orange");
    expect(dishName('Garlic Stir-Fry Romaine')).toBe('Garlic stir-fry romaine');
    expect(dishName('Spinach and lemon salad')).toBe('Spinach and lemon salad');
  });

  it('every classic: only real names keep a capital after the first word', () => {
    const capitals = new Set((world as { name: string }[]).flatMap(({ name }) => dishName(name).split(' ').slice(1).filter((word) => /\p{Lu}/u.test(word))));
    expect([...capitals].sort()).toEqual(['Ali', 'Bourdaloue', 'Caesar', 'Eton', 'Gorgonzola', 'Helene', 'Lorraine', 'Melba', 'Stilton', 'Suzette', 'Tajin', 'Tatin']);
  });
});
