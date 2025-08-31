import { AppConfig } from './types';

export function generateConfig(columns: string[]): AppConfig {
  // Try to intelligently identify common field patterns
  const nameFields = columns.filter(col => 
    /name|Name|NAME/.test(col) || 
    /first/i.test(col) || 
    /last/i.test(col)
  );
  
  const titleFields = columns.filter(col => 
    /title|Title|position|Position|role|Role|job|Job/.test(col)
  );
  
  const companyFields = columns.filter(col => 
    /company|Company|employer|Employer|organization|Organization/.test(col)
  );
  
  const locationFields = columns.filter(col => 
    /location|Location|city|City|address|Address|place|Place/.test(col)
  );
  
  const experienceFields = columns.filter(col => 
    /experience|Experience|years|Years|level|Level|seniority|Seniority/.test(col)
  );
  
  // Build primary display fields (what shows prominently)
  const primaryFields: string[] = [];
  
  // Try to combine first and last name if they exist separately
  const firstNameField = columns.find(col => /first.*name/i.test(col));
  const lastNameField = columns.find(col => /last.*name/i.test(col));
  
  if (firstNameField && lastNameField) {
    primaryFields.push(`${firstNameField}+${lastNameField}`);
  } else if (nameFields.length > 0) {
    primaryFields.push(...nameFields.slice(0, 1));
  }
  
  if (titleFields.length > 0) {
    primaryFields.push(titleFields[0]);
  }
  
  if (companyFields.length > 0) {
    primaryFields.push(companyFields[0]);
  }
  
  // If we don't have enough primary fields, just use the first few columns
  while (primaryFields.length < 3 && primaryFields.length < columns.length) {
    const nextCol = columns.find(col => !primaryFields.includes(col));
    if (nextCol) primaryFields.push(nextCol);
  }
  
  // Build secondary display fields
  const secondaryFields: string[] = [];
  
  if (experienceFields.length > 0) {
    secondaryFields.push(experienceFields[0]);
  }
  
  if (locationFields.length > 0) {
    secondaryFields.push(locationFields[0]);
  }
  
  // Add more fields if needed
  const usedFields = new Set([...primaryFields, ...secondaryFields]);
  for (const col of columns) {
    if (!usedFields.has(col) && secondaryFields.length < 3) {
      secondaryFields.push(col);
    }
  }
  
  return {
    appTitle: 'Interview Evaluator',
    primaryDisplayFields: primaryFields.slice(0, 3),
    secondaryDisplayFields: secondaryFields.slice(0, 3),
    searchableFields: columns,
  };
}

export function formatFieldValue(value: string, fieldName: string): string {
  if (!value) return '';
  
  // Handle combined fields like "FirstName+LastName"
  if (fieldName.includes('+')) {
    return fieldName;
  }
  
  // Handle pipe-separated lists
  if (value.includes(' | ')) {
    return value.split(' | ').join(', ');
  }
  
  return value;
}

export function getCombinedFieldValue(data: Record<string, string>, fieldSpec: string): string {
  if (!data || !fieldSpec) return '';
  
  if (fieldSpec.includes('+')) {
    const fields = fieldSpec.split('+');
    return fields.map(f => data[f] || '').filter(v => v).join(' ');
  }
  return data[fieldSpec] || '';
}