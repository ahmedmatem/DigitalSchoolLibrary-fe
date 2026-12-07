import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ResourceViewerPage } from './resource-viewer-page';
import { ResourceApiService } from '../../../../core/resources/data-access/resource-api.service';
import { ResourceType } from '../../../../core/models/resource-type.model';

describe('resource viewer format dispatch', () => {
  it.each([['epub', ResourceType.Other, true], [null, ResourceType.PdfDocument, false], [null, ResourceType.Video, false], [null, ResourceType.Other, false]] as const)('opens format %s and resource type %s correctly', (format, type, epub) => {
    TestBed.configureTestingModule({ imports: [ResourceViewerPage], providers: [provideRouter([]),
      { provide: ActivatedRoute, useValue: { snapshot: { data: {}, paramMap: { get: () => 'book-id' } } } },
      { provide: ResourceApiService, useValue: { getPublicResource: () => of({ id: 'book-id', type, title: 'Книга' }), getOpenUrl: () => of({ url: 'https://storage.invalid/file', fileFormat: format }) } },
    ] });
    const viewer = TestBed.createComponent(ResourceViewerPage).componentInstance;
    expect(viewer.epub()).toBe(epub);
    if (epub) expect(viewer.resourceUrl()).toMatch(/\/resources\/book-id\/epub$/);
    else expect(viewer.resourceUrl()).toBe('https://storage.invalid/file');
  });
  it('uses the owner/moderator endpoint in the management viewer', () => {
    TestBed.configureTestingModule({ imports: [ResourceViewerPage], providers: [provideRouter([]),
      { provide: ActivatedRoute, useValue: { snapshot: { data: { viewerMode: 'admin' }, paramMap: { get: () => 'book-id' } } } },
      { provide: ResourceApiService, useValue: { getManagementResource: () => of({ id: 'book-id', type: ResourceType.Other, title: 'Книга' }), getManagementOpen: () => of({ url: '/api/resources/book-id/manage-epub', fileFormat: 'epub' }) } },
    ] });
    expect(TestBed.createComponent(ResourceViewerPage).componentInstance.resourceUrl()).toMatch(/\/book-id\/manage-epub$/);
  });
});
