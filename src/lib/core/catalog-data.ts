/**
 * Catalogue validé, lu au build par les pages. Les fichiers JSON sont aussi validés par
 * les collections Astro ; ici on garde leur ordre, qui est significatif (catégories,
 * ordre de recommandation des alternatives).
 */
import { z } from 'astro/zod';
import categoriesJson from '../../data/categories.json';
import servicesJson from '../../data/services.json';
import alternativesJson from '../../data/alternatives.json';
import companiesJson from '../../data/companies.json';
import excludedJson from '../../data/excluded.json';
import recordsJson from '../../data/records.json';
import banksJson from '../../data/banks.json';
import { alternativeSchema, bankSchema, categorySchema, companySchema, excludedSchema, recordsSchema, serviceSchema } from './schema';

export const categories = z.array(categorySchema).parse(categoriesJson);
export const services = z.array(serviceSchema).parse(servicesJson);
export const alternatives = z.array(alternativeSchema).parse(alternativesJson);
export const companies = z.array(companySchema).parse(companiesJson);
export const excluded = z.array(excludedSchema).parse(excludedJson);
export const records = recordsSchema.parse(recordsJson);
export const banks = z.array(bankSchema).parse(banksJson);
