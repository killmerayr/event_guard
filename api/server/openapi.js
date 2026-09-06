const idParameter = {
  name: 'id',
  in: 'path',
  required: true,
  schema: { type: 'integer', format: 'int64' }
};

const jsonResponse = {
  description: 'JSON response',
  content: {
    'application/json': {
      schema: { $ref: '#/components/schemas/ApiResponse' }
    }
  }
};

const crudPaths = (resource, options = {}) => {
  const path = `/api/v1/${resource}`;
  const itemPath = `${path}/{id}`;

  return {
    [path]: {
      get: {
        tags: [options.tag || resource],
        summary: `List ${resource}`,
        responses: { 200: jsonResponse, 500: jsonResponse }
      },
      ...(options.create !== false && { post: {
        tags: [options.tag || resource],
        summary: `Create ${resource.slice(0, -1)}`,
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { type: 'object', additionalProperties: true } } }
        },
        responses: { 201: jsonResponse, 400: jsonResponse, 401: jsonResponse, 403: jsonResponse }
      }})
    },
    [itemPath]: {
      parameters: [idParameter],
      get: {
        tags: [options.tag || resource],
        summary: `Get ${resource.slice(0, -1)} by ID`,
        responses: { 200: jsonResponse, 404: jsonResponse }
      },
      put: {
        tags: [options.tag || resource],
        summary: `Update ${resource.slice(0, -1)}`,
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { type: 'object', additionalProperties: true } } }
        },
        responses: { 200: jsonResponse, 400: jsonResponse, 401: jsonResponse, 403: jsonResponse }
      },
      delete: {
        tags: [options.tag || resource],
        summary: `Delete ${resource.slice(0, -1)}`,
        security: [{ bearerAuth: [] }],
        responses: { 200: jsonResponse, 401: jsonResponse, 403: jsonResponse }
      }
    }
  };
};

const paths = {
  '/api/v1/auth/register': {
    post: {
      tags: ['Authentication'],
      summary: 'Register an employee',
      requestBody: { $ref: '#/components/requestBodies/JsonBody' },
      responses: { 201: jsonResponse, 400: jsonResponse, 409: jsonResponse }
    }
  },
  '/api/v1/auth/login': {
    post: {
      tags: ['Authentication'],
      summary: 'Start login and send a verification code',
      requestBody: { $ref: '#/components/requestBodies/JsonBody' },
      responses: { 200: jsonResponse, 400: jsonResponse, 401: jsonResponse }
    }
  },
  '/api/v1/auth/refresh-token': {
    post: {
      tags: ['Authentication'],
      summary: 'Refresh access token',
      requestBody: { $ref: '#/components/requestBodies/JsonBody' },
      responses: { 200: jsonResponse, 401: jsonResponse }
    }
  },
  '/api/v1/auth/logout': {
    post: {
      tags: ['Authentication'],
      summary: 'Log out',
      responses: { 200: jsonResponse }
    }
  },
  '/api/v1/auth/verify-email': {
    post: {
      tags: ['Authentication'],
      summary: 'Verify an email address',
      requestBody: { $ref: '#/components/requestBodies/JsonBody' },
      responses: { 200: jsonResponse, 400: jsonResponse }
    }
  },
  '/api/v1/auth/verify-login': {
    post: {
      tags: ['Authentication'],
      summary: 'Verify a login code',
      requestBody: { $ref: '#/components/requestBodies/JsonBody' },
      responses: { 200: jsonResponse, 400: jsonResponse, 401: jsonResponse }
    }
  },
  '/api/v1/auth/resend-code': {
    post: {
      tags: ['Authentication'],
      summary: 'Resend a verification code',
      requestBody: { $ref: '#/components/requestBodies/JsonBody' },
      responses: { 200: jsonResponse, 400: jsonResponse }
    }
  },
  '/api/v1/auth/profile': {
    get: {
      tags: ['Authentication'],
      summary: 'Get the current employee profile',
      security: [{ bearerAuth: [] }],
      responses: { 200: jsonResponse, 401: jsonResponse }
    },
    put: {
      tags: ['Authentication'],
      summary: 'Update the current employee profile',
      security: [{ bearerAuth: [] }],
      requestBody: { $ref: '#/components/requestBodies/JsonBody' },
      responses: { 200: jsonResponse, 400: jsonResponse, 401: jsonResponse }
    }
  },
  '/api/v1/auth/change-password': {
    post: {
      tags: ['Authentication'],
      summary: 'Change the current employee password',
      security: [{ bearerAuth: [] }],
      requestBody: { $ref: '#/components/requestBodies/JsonBody' },
      responses: { 200: jsonResponse, 400: jsonResponse, 401: jsonResponse }
    }
  },
  '/api/v1/events/{id}/position': {
    patch: {
      tags: ['Events'],
      summary: 'Update an event position',
      security: [{ bearerAuth: [] }],
      parameters: [idParameter],
      requestBody: { $ref: '#/components/requestBodies/JsonBody' },
      responses: { 200: jsonResponse, 400: jsonResponse, 401: jsonResponse, 403: jsonResponse }
    }
  },
  '/api/v1/events/{id}/incidents': {
    get: {
      tags: ['Incidents'],
      summary: 'List incidents for an event',
      security: [{ bearerAuth: [] }],
      parameters: [idParameter],
      responses: { 200: jsonResponse, 401: jsonResponse }
    },
    post: {
      tags: ['Incidents'],
      summary: 'Create an incident for an event',
      security: [{ bearerAuth: [] }],
      parameters: [idParameter],
      requestBody: { $ref: '#/components/requestBodies/JsonBody' },
      responses: { 201: jsonResponse, 400: jsonResponse, 401: jsonResponse }
    }
  },
  '/api/v1/camera/random': {
    get: {
      tags: ['Cameras'],
      summary: 'Get a random camera',
      responses: { 200: jsonResponse, 404: jsonResponse }
    }
  },
  '/api/v1/camera/{id}': {
    get: {
      tags: ['Cameras'],
      summary: 'Get a camera by ID',
      parameters: [idParameter],
      responses: { 200: jsonResponse, 404: jsonResponse }
    }
  },
  '/api/v1/windy/webcams': {
    get: {
      tags: ['Windy'],
      summary: 'Proxy the Windy webcams list',
      parameters: [
        { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1 } },
        { name: 'order', in: 'query', schema: { type: 'string' } }
      ],
      responses: { 200: jsonResponse, 401: jsonResponse, 500: jsonResponse }
    }
  },
  '/api/v1/windy/webcams/{id}': {
    get: {
      tags: ['Windy'],
      summary: 'Proxy a Windy webcam by ID',
      parameters: [idParameter],
      responses: { 200: jsonResponse, 401: jsonResponse, 500: jsonResponse }
    }
  }
};

for (const resource of ['venues', 'visitors', 'employee-accounts', 'events']) {
  Object.assign(paths, crudPaths(resource));
}
Object.assign(paths, crudPaths('incidents', { create: false }));

for (const resource of ['event-types', 'incident-statuses', 'threat-levels', 'access-levels', 'positions', 'visitor-statuses', 'ticket-statuses']) {
  Object.assign(paths, crudPaths(resource, { tag: 'Reference data' }));
}

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'Event Guard API',
    version: '1.0.0',
    description: 'REST API for the Event Security Management System.'
  },
  servers: [{ url: 'http://localhost:3000', description: 'Local server' }],
  tags: [
    { name: 'Authentication' },
    { name: 'Reference data' },
    { name: 'Venues' },
    { name: 'Visitors' },
    { name: 'Employee accounts' },
    { name: 'Events' },
    { name: 'Incidents' },
    { name: 'Cameras' },
    { name: 'Windy' }
  ],
  paths,
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }
    },
    requestBodies: {
      JsonBody: {
        required: true,
        content: { 'application/json': { schema: { type: 'object', additionalProperties: true } } }
      }
    },
    schemas: {
      ApiResponse: {
        type: 'object',
        description: 'API response envelope. The data shape depends on the endpoint.',
        properties: {
          success: { type: 'boolean' },
          status: { type: 'integer' },
          message: { type: 'string' },
          data: {}
        }
      }
    }
  }
};
