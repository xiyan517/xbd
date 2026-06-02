<template>
    <table>
      <thead>
        <tr>
          <th>ID</th>
          <th>设备号</th>
          <th>异常时间</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="device in devices" :key="device.id" @click="selectDevice(device.id)">
          <td>{{ device.id }}</td>
          <td>{{ device.deviceNumber }}</td>
          <td>{{ device.exceptionTime }}</td>
        </tr>
      </tbody>
    </table>
  </template>
  
  <script>
  export default {
    props: {
      devices: Array
    },
    methods: {
      selectDevice(id) {
        this.$emit('select-device', id);
      }
    }
  };
  </script>
  
  <style scoped>
  table {
    width: 100%;
    border-collapse: collapse;
  }
  th, td {
    border: 1px solid #ddd;
    padding: 8px;
  }
  th {
    background-color: #f4f4f4;
  }
  tr:hover {
    background-color: #f1f1f1;
  }
  </style>
  