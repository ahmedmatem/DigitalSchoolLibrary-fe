import { getResourceFileValidationError, RESOURCE_FILE_ACCEPT } from './resource-file-validation.util';
import { ResourceType } from '../../models/resource-type.model';
import { ResourceCollectionType } from '../../resources/models/resource-collection-type.model';

describe('EPUB upload format', () => {
  const file = { name: 'Книга.EPUB', type: '', size: 1024 };
  it('accepts EPUB with missing or generic browser MIME in the e-library', () => {
    expect(RESOURCE_FILE_ACCEPT).toContain('.epub');
    expect(getResourceFileValidationError(file, ResourceType.Other)).toBeNull();
    expect(getResourceFileValidationError({ ...file, type: 'application/octet-stream' }, ResourceType.Other)).toBeNull();
  });
  it('rejects educational collection, wrong semantic type and oversized files', () => {
    expect(getResourceFileValidationError(file, ResourceType.Other, ResourceCollectionType.EducationalResources)).toContain('Е-библиотеката');
    expect(getResourceFileValidationError(file, ResourceType.PdfDocument)).toContain('Друго');
    expect(getResourceFileValidationError({ ...file, size: 50 * 1024 * 1024 + 1 }, ResourceType.Other)).toContain('50 MB');
  });
  it('retains PDF and video behavior and enum numeric values', () => {
    expect(getResourceFileValidationError({ name: 'file.pdf', type: 'application/pdf', size: 100 }, ResourceType.PdfDocument)).toBeNull();
    expect(getResourceFileValidationError({ name: 'video.mp4', type: 'video/mp4', size: 100 }, ResourceType.Video)).toBeNull();
    expect(getResourceFileValidationError({ name: 'video.mp4', type: 'video/mp4', size: 100 }, ResourceType.Other)).toContain('Видео');
    expect(ResourceType.Other).toBe(9); expect(ResourceType.PdfDocument).toBe(1);
  });
});
