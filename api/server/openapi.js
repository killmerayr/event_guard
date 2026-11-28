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

const writeSecurity = [{ cookieAuth: [] }, { bearerAuth: [] }];

const requestBody = (schema, required = true) => ({
  required,
  content: {
    'application/json': {
      schema: { $ref: `#/components/schemas/${schema}` }
    }
  }
});

const crudPaths = (resource, options = {}) => {
  const path = `/api/v1/${resource}`;
  const itemPath = `${path}/{id}`;
  const tag = options.tag || ({
    venues: 'Venues',
    visitors: 'Visitors',
    'employee-accounts': 'Employee accounts',
    events: 'Events',
    incidents: 'Incidents'
  }[resource] || resource);

  return {
    [path]: {
      get: {
        tags: [tag],
        summary: `List ${resource}`,
        ...(options.readSecurity && { security: options.readSecurity }),
        responses: { 200: jsonResponse, 401: jsonResponse, 403: jsonResponse, 500: jsonResponse }
      },
      ...(options.create !== false && { post: {
        tags: [tag],
        summary: `Create ${resource.slice(0, -1)}`,
        security: options.writeSecurity || writeSecurity,
        requestBody: requestBody(options.requestSchema || 'GenericRequest'),
        responses: { 201: jsonResponse, 400: jsonResponse, 401: jsonResponse, 403: jsonResponse, 404: jsonResponse, 409: jsonResponse, 500: jsonResponse }
      }})
    },
    [itemPath]: {
      parameters: [idParameter],
      ...(options.detail !== false && { get: {
        tags: [tag],
        summary: `Get ${resource.slice(0, -1)} by ID`,
        ...(options.readSecurity && { security: options.readSecurity }),
        responses: { 200: jsonResponse, 401: jsonResponse, 403: jsonResponse, 404: jsonResponse, 500: jsonResponse }
      }}),
      put: {
        tags: [tag],
        summary: `Update ${resource.slice(0, -1)}`,
        security: options.writeSecurity || writeSecurity,
        requestBody: requestBody(options.updateSchema || options.requestSchema || 'GenericRequest'),
        responses: { 200: jsonResponse, 400: jsonResponse, 401: jsonResponse, 403: jsonResponse, 404: jsonResponse, 409: jsonResponse, 500: jsonResponse }
      },
      delete: {
        tags: [tag],
        summary: `Delete ${resource.slice(0, -1)}`,
        security: options.writeSecurity || writeSecurity,
        responses: { 200: jsonResponse, 401: jsonResponse, 403: jsonResponse, 404: jsonResponse, 500: jsonResponse }
      }
    }
  };
};

const paths = {
  '/api/v1/auth/register': {
    post: {
      tags: ['Authentication'],
      summary: 'Register an employee',
      requestBody: requestBody('RegisterRequest'),
      responses: { 201: jsonResponse, 400: jsonResponse, 403: jsonResponse, 409: jsonResponse, 500: jsonResponse }
    }
  },
  '/api/v1/auth/login': {
    post: {
      tags: ['Authentication'],
      summary: 'Start login and send a verification code',
      requestBody: requestBody('LoginRequest'),
      responses: { 200: jsonResponse, 400: jsonResponse, 401: jsonResponse, 403: jsonResponse, 500: jsonResponse }
    }
  },
  '/api/v1/auth/refresh-token': {
    post: {
      tags: ['Authentication'],
      summary: 'Refresh access token',
      requestBody: requestBody('RefreshTokenRequest', false),
      responses: { 200: jsonResponse, 401: jsonResponse, 500: jsonResponse }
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
      requestBody: requestBody('VerificationCodeRequest'),
      responses: { 200: jsonResponse, 400: jsonResponse, 500: jsonResponse }
    }
  },
  '/api/v1/auth/verify-login': {
    post: {
      tags: ['Authentication'],
      summary: 'Verify a login code',
      requestBody: requestBody('VerificationCodeRequest'),
      responses: { 200: jsonResponse, 400: jsonResponse, 401: jsonResponse, 500: jsonResponse }
    }
  },
  '/api/v1/auth/resend-code': {
    post: {
      tags: ['Authentication'],
      summary: 'Resend a verification code',
      requestBody: requestBody('AccountIdRequest'),
      responses: { 200: jsonResponse, 400: jsonResponse, 404: jsonResponse, 500: jsonResponse }
    }
  },
  '/api/v1/auth/profile': {
    get: {
      tags: ['Authentication'],
      summary: 'Get the current employee profile',
      security: [{ cookieAuth: [] }, { bearerAuth: [] }],
      responses: { 200: jsonResponse, 401: jsonResponse }
    },
    put: {
      tags: ['Authentication'],
      summary: 'Update the current employee profile',
      security: [{ cookieAuth: [] }, { bearerAuth: [] }],
      requestBody: requestBody('UpdateProfileRequest'),
      responses: { 200: jsonResponse, 400: jsonResponse, 401: jsonResponse, 409: jsonResponse, 500: jsonResponse }
    }
  },
  '/api/v1/auth/change-password': {
    post: {
      tags: ['Authentication'],
      summary: 'Change the current employee password',
      security: [{ cookieAuth: [] }, { bearerAuth: [] }],
      requestBody: requestBody('ChangePasswordRequest'),
      responses: { 200: jsonResponse, 400: jsonResponse, 401: jsonResponse, 500: jsonResponse }
    }
  },
  '/api/v1/events/{id}/position': {
    patch: {
      tags: ['Events'],
      summary: 'Update an event position',
      security: [{ cookieAuth: [] }, { bearerAuth: [] }],
      parameters: [idParameter],
      requestBody: requestBody('EventPositionRequest'),
      responses: { 200: jsonResponse, 400: jsonResponse, 401: jsonResponse, 403: jsonResponse, 404: jsonResponse, 500: jsonResponse }
    }
  },
  '/api/v1/events/{id}/incidents': {
    get: {
      tags: ['Incidents'],
      summary: 'List incidents for an event',
      security: [{ cookieAuth: [] }, { bearerAuth: [] }],
      parameters: [idParameter],
      responses: { 200: jsonResponse, 401: jsonResponse }
    },
    post: {
      tags: ['Incidents'],
      summary: 'Create an incident for an event',
      security: [{ cookieAuth: [] }, { bearerAuth: [] }],
      parameters: [idParameter],
      requestBody: requestBody('IncidentRequest'),
      responses: { 201: jsonResponse, 400: jsonResponse, 401: jsonResponse, 403: jsonResponse, 404: jsonResponse, 500: jsonResponse }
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

Object.assign(paths, crudPaths('venues', { requestSchema: 'VenueRequest' }));
Object.assign(paths, crudPaths('visitors', {
  readSecurity: writeSecurity,
  requestSchema: 'VisitorRequest'
}));
Object.assign(paths, crudPaths('employee-accounts', {
  readSecurity: writeSecurity,
  requestSchema: 'EmployeeAccountRequest',
  updateSchema: 'EmployeeAccountUpdateRequest'
}));
Object.assign(paths, crudPaths('events', { requestSchema: 'EventRequest' }));
Object.assign(paths, crudPaths('incidents', {
  create: false,
  detail: false,
  readSecurity: writeSecurity,
  requestSchema: 'IncidentRequest'
}));

for (const resource of ['event-types', 'incident-statuses', 'threat-levels', 'access-levels', 'positions', 'visitor-statuses', 'ticket-statuses']) {
  Object.assign(paths, crudPaths(resource, {
    tag: 'Reference data',
    writeSecurity,
    requestSchema: 'ReferenceDataRequest'
  }));
}

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'Event Guard API',
    version: '1.0.0',
    description: 'REST API for the Event Security Management System.'
  },
  servers: [{ url: '/', description: 'Current host' }],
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
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      cookieAuth: { type: 'apiKey', in: 'cookie', name: 'accessToken' }
    },
    schemas: {
      GenericRequest: {
        type: 'object',
        additionalProperties: true,
        description: 'Request shape varies by endpoint.'
      },
      ReferenceDataRequest: {
        type: 'object',
        required: ['name'],
        properties: { name: { type: 'string', minLength: 1 } }
      },
      RegisterRequest: {
        type: 'object',
        required: ['surname', 'name', 'login', 'password', 'email'],
        properties: {
          surname: { type: 'string' },
          name: { type: 'string' },
          login: { type: 'string' },
          password: { type: 'string', minLength: 8, format: 'password' },
          email: { type: 'string', format: 'email' },
          position_id: { type: 'integer' }
        }
      },
      LoginRequest: {
        type: 'object',
        required: ['login', 'password'],
        properties: {
          login: { type: 'string' },
          password: { type: 'string', format: 'password' }
        }
      },
      RefreshTokenRequest: {
        type: 'object',
        properties: { refreshToken: { type: 'string' } },
        description: 'Optional when the refresh token is sent in the HttpOnly refreshToken cookie.'
      },
      VerificationCodeRequest: {
        type: 'object',
        required: ['account_id', 'code'],
        properties: {
          account_id: { type: 'integer' },
          code: { type: 'string', minLength: 6, maxLength: 6 }
        }
      },
      AccountIdRequest: {
        type: 'object',
        required: ['account_id'],
        properties: { account_id: { type: 'integer' } }
      },
      UpdateProfileRequest: {
        type: 'object',
        required: ['surname', 'name', 'email'],
        properties: {
          surname: { type: 'string' },
          name: { type: 'string' },
          patronymic: { type: 'string', nullable: true },
          email: { type: 'string', format: 'email' }
        }
      },
      ChangePasswordRequest: {
        type: 'object',
        required: ['currentPassword', 'newPassword', 'confirmPassword'],
        properties: {
          currentPassword: { type: 'string', format: 'password' },
          newPassword: { type: 'string', minLength: 8, format: 'password' },
          confirmPassword: { type: 'string', format: 'password' }
        }
      },
      VenueRequest: {
        type: 'object',
        required: ['name', 'capacity', 'area', 'threat_level_id'],
        properties: {
          name: { type: 'string', maxLength: 100 },
          capacity: { type: 'integer', minimum: 1 },
          area: { type: 'number', exclusiveMinimum: 0 },
          is_open: { type: 'boolean' },
          threat_level_id: { type: 'integer' },
          map_x: { type: 'number', nullable: true },
          map_y: { type: 'number', nullable: true },
          map_zone: { type: 'integer', nullable: true }
        }
      },
      VisitorRequest: {
        type: 'object',
        required: ['surname', 'name', 'visitor_status_id'],
        properties: {
          surname: { type: 'string' },
          name: { type: 'string' },
          patronymic: { type: 'string', nullable: true },
          phone: { type: 'string', nullable: true },
          passport_data: { type: 'string', nullable: true },
          visitor_status_id: { type: 'integer' }
        }
      },
      EmployeeAccountRequest: {
        type: 'object',
        required: ['access_level_id', 'position_id', 'surname', 'name', 'login', 'password', 'email'],
        properties: {
          surname: { type: 'string' },
          name: { type: 'string' },
          patronymic: { type: 'string', nullable: true },
          login: { type: 'string' },
          password: { type: 'string', minLength: 8, format: 'password' },
          email: { type: 'string', format: 'email' },
          position_id: { type: 'integer' },
          access_level_id: { type: 'integer' }
        }
      },
      EmployeeAccountUpdateRequest: {
        type: 'object',
        properties: {
          access_level_id: { type: 'integer' },
          position_id: { type: 'integer' },
          surname: { type: 'string' },
          name: { type: 'string' },
          patronymic: { type: 'string', nullable: true },
          email: { type: 'string', format: 'email' }
        },
        minProperties: 1
      },
      EventRequest: {
        type: 'object',
        required: ['title', 'event_type_id', 'start_date', 'ticket_price'],
        properties: {
          title: { type: 'string', maxLength: 200 },
          event_type_id: { type: 'integer' },
          venue_id: { type: 'integer', nullable: true },
          incident_status_id: { type: 'integer' },
          responsible_id: { type: 'integer', nullable: true },
          incident_name: { type: 'string', nullable: true },
          map_x: { type: 'number', nullable: true },
          map_y: { type: 'number', nullable: true },
          start_date: { type: 'string', format: 'date-time' },
          end_date: { type: 'string', format: 'date-time', nullable: true },
          ticket_price: {
            oneOf: [
              { type: 'number', enum: [0] },
              { type: 'number', minimum: 500, maximum: 10000 }
            ]
          },
          description: { type: 'string', nullable: true }
        }
      },
      EventPositionRequest: {
        type: 'object',
        required: ['map_x', 'map_y'],
        properties: {
          map_x: { type: 'number' },
          map_y: { type: 'number' }
        }
      },
      IncidentRequest: {
        type: 'object',
        required: ['name', 'status_id'],
        properties: {
          name: { type: 'string', maxLength: 200 },
          status_id: { type: 'integer' },
          reported_by: { type: 'integer', nullable: true },
          description: { type: 'string', nullable: true }
        }
      },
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
